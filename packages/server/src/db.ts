/**
 * Ce que le serveur attend de la base : appeler une fonction SQL, lire une ligne, reconnaître un
 * jeton. Le vrai client Supabase a cette forme ; `packages/server` ne l'importe pas (règle C-07) :
 * la fonction Supabase le branche, les tests branchent une fausse base.
 * Tout ce qui revient de la base est `unknown` : on le vérifie avant de s'en servir (règle C-01).
 */

import { isCount, isRecord } from "@o27/core";

export { isCount, isRecord };

/** La réponse de la base : une valeur, ou une erreur (`null` quand tout va bien). */
export interface DbResult {
  readonly data: unknown;
  readonly error: unknown;
}

/** Une lecture de table, filtre après filtre : attendue, ses lignes ; ou une seule (ou aucune). */
export interface DbQuery extends PromiseLike<DbResult> {
  readonly eq: (column: string, value: unknown) => DbQuery;
  readonly in: (column: string, values: readonly string[]) => DbQuery;
  readonly lte: (column: string, value: string) => DbQuery;
  readonly order: (column: string, options: { readonly ascending: boolean }) => DbQuery;
  readonly limit: (count: number) => DbQuery;
  readonly maybeSingle: () => PromiseLike<DbResult>;
}

export interface DbClient {
  /** Appelle une fonction SQL. Comme le vrai client, rien ne part tant qu'on n'attend pas. */
  readonly rpc: (name: string, args: Readonly<Record<string, unknown>>) => PromiseLike<DbResult>;
  readonly from: (table: string) => { readonly select: (columns: string) => DbQuery };
}

export interface AuthClient {
  /** Le compte qui porte ce jeton ; une erreur si le jeton est faux ou périmé. */
  readonly getUser: (token: string) => PromiseLike<DbResult>;
  /** Supprime un compte, et tout ce qui est à lui. */
  readonly deleteUser: (playerId: string) => PromiseLike<{ readonly error: unknown }>;
}

/** Un compte reconnu par son jeton. */
export interface Account {
  readonly id: string;
  /** Un compte sans e-mail, créé à la première visite. */
  readonly anonymous: boolean;
}

export type AccountReading =
  | { readonly kind: "known"; readonly account: Account }
  | { readonly kind: "refused" }
  | { readonly kind: "failed"; readonly error: unknown };

const REFUSALS: readonly unknown[] = [400, 401, 403, 404];

export function readAccount({ data, error }: DbResult): AccountReading {
  if (error !== null) {
    const refused = isRecord(error) && REFUSALS.includes(error.status);
    return refused ? { kind: "refused" } : { kind: "failed", error };
  }
  const user = isRecord(data) ? data.user : null;
  if (!isRecord(user) || typeof user.id !== "string") {
    return { kind: "failed", error: unreadable("getUser") };
  }
  return { kind: "known", account: { id: user.id, anonymous: user.is_anonymous === true } };
}

/**
 * Une erreur renvoyée par la base, portée jusqu'au journal. Le journal écrit l'erreur de la base
 * elle-même (`journalOf`), comme avant que la logique ne quitte la fonction Supabase.
 */
export class DbFailure extends Error {
  constructor(failure: unknown) {
    super("Erreur de la base", { cause: failure });
    this.name = "DbFailure";
  }
}

/** Ce qu'on écrit au journal pour une panne : l'erreur de la base, telle qu'elle est venue. */
export function journalOf(error: unknown): unknown {
  return error instanceof DbFailure ? error.cause : error;
}

export function dataOf({ data, error }: DbResult): unknown {
  if (error !== null) throw new DbFailure(error);
  return data;
}

/** Une fonction de la base qui doit réussir : son erreur remonte. */
export async function mustCall(
  db: DbClient,
  name: string,
  args: Readonly<Record<string, unknown>>,
): Promise<unknown> {
  return dataOf(await db.rpc(name, args));
}

/** Une valeur de la base qui n'a pas la forme attendue : une panne, jamais une partie faussée. */
export function unreadable(what: string): Error {
  return new Error(`Réponse illisible de la base : ${what}`);
}
