/**
 * Une fausse base Supabase : elle note chaque appel, avec ses arguments, et répond ce qu'on lui
 * dit. Comme le vrai client, un appel ne part que quand on l'attend. Sert aux tests.
 */
import { toB64url, utf8 } from "./push";
import type { AuthClient, DbClient, DbQuery, DbResult } from "./db";

/** Un appel reçu : `rpc` d'une fonction SQL, ou lecture d'une table (`from`, filtres compris). */
export interface FakeCall {
  readonly kind: "rpc" | "from" | "auth";
  readonly name: string;
  readonly args: unknown;
}

type Answer = (args: Readonly<Record<string, unknown>>) => DbResult;
type Row = (filters: Readonly<Record<string, unknown>>) => DbResult;

export interface SeasonRow {
  readonly id: number;
  readonly debut: string;
  readonly graine: number;
  readonly interrompue?: boolean;
}

export interface FakeDb extends DbClient {
  readonly calls: FakeCall[];
  /** Ce que renvoie une fonction SQL : sa valeur, sans erreur. */
  readonly answer: (
    name: string,
    data: (args: Readonly<Record<string, unknown>>) => unknown,
  ) => void;
  /** Une fonction SQL qui répond par une erreur. */
  readonly fail: (name: string, error: unknown) => void;
  /** Une fonction SQL dont l'appel lui-même échoue (la base ne répond pas). */
  readonly breakDown: (name: string, error: unknown) => void;
  readonly table: (name: string, row: Row) => void;
  readonly seasons: (list: () => readonly SeasonRow[]) => void;
  readonly plates: (list: () => ReadonlyMap<string, unknown>) => void;
  /** Les appels à une fonction SQL, dans l'ordre. */
  readonly argsOf: (name: string) => unknown[];
}

/**
 * Comme `prendre_jeton` dans la base : une fenêtre fixe par joueur et par chemin. La première
 * demande ouvre la fenêtre ; au-delà de `p_max` demandes, la réponse est faux jusqu'à la suivante.
 */
function createRateWindows(): Answer {
  const windows = new Map<string, { readonly start: number; readonly count: number }>();
  return (args) => {
    const key = `${String(args.p_joueur)}/${String(args.p_chemin)}`;
    const now = Number(args.p_maintenant);
    const max = Number(args.p_max);
    const length = Number(args.p_fenetre_ms);
    const open = windows.get(key);
    const next =
      open === undefined || open.start + length <= now
        ? { start: now, count: 1 }
        : { start: open.start, count: Math.min(open.count, max) + 1 };
    windows.set(key, next);
    return { data: next.count <= max, error: null };
  };
}

function lazy(run: () => DbResult): PromiseLike<DbResult> {
  return {
    then: (resolve, reject) => Promise.resolve().then(run).then(resolve, reject),
  };
}

export function createFakeDb(): FakeDb {
  const calls: FakeCall[] = [];
  // Les limites de débit vivent dans la fausse base comme dans la vraie : on peut les remplacer.
  const answers = new Map<string, Answer>([["prendre_jeton", createRateWindows()]]);
  const rows = new Map<string, Row>();

  const read = (table: string, steps: unknown[], filters: Record<string, unknown>) => {
    calls.push({ kind: "from", name: table, args: steps });
    const row = rows.get(table);
    if (row === undefined) throw new Error(`table inattendue : ${table}`);
    return lazy(() => row(filters));
  };

  const query = (table: string, steps: unknown[], filters: Record<string, unknown>): DbQuery => ({
    then: (resolve, reject) => read(table, steps, filters).then(resolve, reject),
    eq: (column, value) => {
      filters[column] = value;
      return query(table, [...steps, ["eq", column, value]], filters);
    },
    in: (column, values) => {
      filters[column] = values;
      return query(table, [...steps, ["in", column, values]], filters);
    },
    lte: (column, value) => {
      filters[`${column} <=`] = value;
      return query(table, [...steps, ["lte", column, value]], filters);
    },
    order: (column, options) => query(table, [...steps, ["order", column, options]], filters),
    limit: (count) => query(table, [...steps, ["limit", count]], filters),
    maybeSingle: () => read(table, steps, filters),
  });

  return {
    calls,
    answer: (name, data) => answers.set(name, (args) => ({ data: data(args), error: null })),
    fail: (name, error) => answers.set(name, () => ({ data: null, error })),
    breakDown: (name, error) =>
      answers.set(name, () => {
        throw error;
      }),
    table: (name, row) => rows.set(name, row),
    seasons: (list) =>
      rows.set("saisons", (filters) => {
        const limit = Date.parse(String(filters["debut <="]));
        const started = list().filter(
          (season) =>
            Date.parse(season.debut) <= limit &&
            (filters.interrompue === undefined || season.interrompue !== true),
        );
        started.sort((one, other) => Date.parse(other.debut) - Date.parse(one.debut));
        return { data: started[0] ?? null, error: null };
      }),
    plates: (list) =>
      rows.set("planches", ({ joueur, saison }) => {
        const planche = list().get(`${String(joueur)}/${String(saison)}`);
        return { data: planche === undefined ? null : { planche }, error: null };
      }),
    argsOf: (name) => calls.filter((call) => call.name === name).map((call) => call.args),
    rpc(name, args) {
      calls.push({ kind: "rpc", name, args });
      const answer = answers.get(name);
      if (answer === undefined) throw new Error(`fonction inattendue : ${name}`);
      return lazy(() => answer(args));
    },
    from: (table) => ({ select: (columns) => query(table, [["select", columns]], {}) }),
  };
}

export type FakeAccounts = Readonly<
  Record<string, { readonly id: string; readonly is_anonymous: boolean }>
>;

export function segment(value: unknown): string {
  return toB64url(utf8(JSON.stringify(value)));
}

export function signedToken(accounts: FakeAccounts, name: string): string {
  const sub = accounts[name]?.id ?? "b0000000-0000-4000-8000-000000000001";
  return [segment({ alg: "ES256" }), segment({ sub }), name].join(".");
}

/** Des comptes connus par leur jeton ; les suppressions sont notées dans `calls`. */
export function createFakeAuth(
  calls: FakeCall[],
  accounts: FakeAccounts,
): AuthClient & {
  failDelete: (error: unknown) => void;
  failUser: (name: string, error: unknown) => void;
} {
  let deleteError: unknown = null;
  const down = new Map<string, unknown>();
  return {
    failDelete: (error) => {
      deleteError = error;
    },
    failUser: (name, error) => {
      down.set(name, error);
    },
    getUser(token) {
      const name = token.split(".")[2] ?? token;
      calls.push({ kind: "auth", name: "getUser", args: name });
      const user = accounts[name];
      if (user !== undefined && !down.has(name)) {
        return Promise.resolve({ data: { user }, error: null });
      }
      const error = down.has(name) ? down.get(name) : { message: "inconnu", status: 403 };
      return Promise.resolve({ data: { user: null }, error });
    },
    deleteUser(playerId) {
      calls.push({ kind: "auth", name: "deleteUser", args: playerId });
      return Promise.resolve({ error: deleteError });
    },
  };
}
