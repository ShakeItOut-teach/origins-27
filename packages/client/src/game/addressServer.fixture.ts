/**
 * Un faux serveur pour les essais du déménagement vers la nouvelle adresse (ADR 0132) : il fait
 * tourner les jetons comme Supabase, et tient les déménagements comme les migrations (testées
 * pour de bon dans `supabase/tests`).
 * Un jeton de renouvellement déjà servi, présenté de nouveau, ferait tomber toute la session :
 * `reused` le note, et chaque essai vérifie qu'il reste vide.
 */
import { deviceCrypto } from "./newAddress";

export const SERVER = { url: "https://jeu.test", key: "cle-publique" };
const DAY = 86_400_000;
const CODE_MS = 5 * 60_000;
const { digest, secret } = deviceCrypto(globalThis.crypto);

interface User {
  readonly anonymous: boolean;
  readonly harvests: number;
  readonly named?: boolean;
  deleted: boolean;
}

export interface Move {
  readonly user: string;
  readonly device: string;
  readonly session: { readonly access: string; readonly refresh: string };
  readonly created: number;
  readonly expires: number;
  state: "attente" | "parti" | "annule";
  by: string | null;
  secret: boolean;
  known: boolean;
}

type Answer = readonly [number, unknown];
type Fields = Readonly<Record<string, unknown>>;

/** Ce que le serveur sait, et ce que l'essai peut régler. */
interface Db {
  readonly clock: () => number;
  readonly users: Map<string, User>;
  readonly refreshes: Map<string, { readonly user: string; live: boolean }>;
  readonly accesses: Map<string, { readonly user: string; expired: boolean }>;
  readonly moves: Map<string, Move>;
  readonly state: {
    /** Les jetons servis présentés de nouveau : la session entière tomberait. */
    readonly reused: string[];
    down: boolean;
    /** Le serveur ne répond plus du tout (l'appel n'aboutit qu'en étant coupé). */
    silent: boolean;
    crowded: boolean;
    deletion: "done" | "cut" | "broken";
    /** La prochaine réponse du jeu se perd en route, après avoir été traitée. */
    loseNextReply: boolean;
    readonly calls: { readonly path: string; readonly body: unknown }[];
  };
  n: number;
}

/** L'adresse demandée à `fetch`, quelle que soit sa forme. */
export function urlOf(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  return input instanceof URL ? input.href : input.url;
}

function grant(db: Db, user: string) {
  db.n += 1;
  db.accesses.set(`A${String(db.n)}`, { user, expired: false });
  db.refreshes.set(`R${String(db.n)}`, { user, live: true });
  return { access_token: `A${String(db.n)}`, refresh_token: `R${String(db.n)}` };
}

function addUser(db: Db, anonymous: boolean, harvests = 0): string {
  db.n += 1;
  const id = `u${String(db.n)}`;
  db.users.set(id, { anonymous, harvests, deleted: false });
  return id;
}

function refresh(db: Db, token: unknown): Answer {
  const found = typeof token === "string" ? db.refreshes.get(token) : undefined;
  if (found === undefined) return [400, {}];
  if (!found.live) {
    db.state.reused.push(String(token));
    for (const other of db.refreshes.values()) if (other.user === found.user) other.live = false;
    return [400, {}];
  }
  found.live = false;
  return [200, grant(db, found.user)];
}

function close(move: Move, to: Move["state"], status: string): Answer {
  move.state = to;
  move.secret = false;
  return [200, { status }];
}

/** Sans le secret de l'appareil : rien n'est pris ; un code en attente est annulé (F-06). */
function endOf(db: Db, move: Move): Answer {
  if (move.state === "parti") return [200, { status: "gone" }];
  if (move.state === "annule") return [200, { status: "cancelled" }];
  return close(move, "annule", move.expires > db.clock() ? "cancelled" : "expired");
}

const isKept = (user: User | undefined): boolean =>
  user?.anonymous !== true || user.harvests > 0 || user.named === true;

function takeAgain(db: Db, move: Move, caller: string, kept: boolean): Answer {
  if (move.by === caller && move.secret && move.created > db.clock() - DAY) {
    if (kept && !move.known) return ((move.by = null), close(move, "annule", "conflict"));
    return [200, { status: "moved", session: move.session }];
  }
  return [200, { status: move.user === caller ? "same" : "gone" }];
}

/** `prendre_demenagement` : seul l'appareil attendu prend le code, une seule fois. */
async function take(db: Db, body: Fields, caller: string): Promise<Answer> {
  const move = typeof body.prendre === "string" ? db.moves.get(body.prendre) : undefined;
  const device = typeof body.preuve === "string" ? await digest(body.preuve) : "";
  if (move === undefined) return [200, { status: "unknown" }];
  if (move.device !== device) return endOf(db, move);
  const kept = isKept(db.users.get(caller));
  if (move.state === "parti") return takeAgain(db, move, caller, kept);
  if (move.state === "annule") return [200, { status: "cancelled" }];
  if (move.expires <= db.clock()) return close(move, "annule", "expired");
  if (move.user === caller) return ((move.by = caller), close(move, "parti", "same"));
  if (kept) return close(move, "annule", "conflict");
  move.state = "parti";
  move.by = caller;
  return [200, { status: "moved", session: move.session }];
}

/** `reprendre_demenagement` : ce qu'est devenu le code de ce joueur. */
function keep(db: Db, body: Fields, caller: string): Answer {
  const move = typeof body.reprendre === "string" ? db.moves.get(body.reprendre) : undefined;
  if (move?.user !== caller) return [200, { status: "unknown" }];
  if (move.state === "parti") return ((move.known = true), [200, { status: "gone" }]);
  if (move.state === "attente" && move.expires > db.clock()) return [200, { status: "waiting" }];
  return close(move, "annule", "kept");
}

/** `donner_demenagement` : un nouveau code, qui annule le précédent encore en attente. */
function give(db: Db, body: Fields, caller: string, token: string): Answer {
  for (const move of db.moves.values()) {
    if (move.user === caller && move.state === "attente") close(move, "annule", "");
  }
  const code = secret();
  db.moves.set(code, {
    user: caller,
    device: String(body.appareil),
    session: { access: token, refresh: String(body.donner) },
    created: db.clock(),
    expires: db.clock() + CODE_MS,
    state: "attente",
    by: null,
    secret: true,
    known: false,
  });
  return [200, { code }];
}

function game(db: Db, route: string, body: Fields, caller: string, token: string) {
  if (route === "supprimer" && db.state.deletion === "cut") throw new TypeError("réseau");
  if (route === "supprimer" && db.state.deletion === "broken") {
    return Promise.resolve<Answer>([500, {}]);
  }
  if (route === "supprimer") {
    const user = db.users.get(caller);
    if (user !== undefined) user.deleted = true;
    for (const move of db.moves.values()) if (move.by === caller) move.by = null;
    return Promise.resolve<Answer>([200, { deleted: true }]);
  }
  if (route === "notifications") return Promise.resolve<Answer>([200, {}]);
  if ("donner" in body) return Promise.resolve(give(db, body, caller, token));
  if ("prendre" in body) return take(db, body, caller);
  return Promise.resolve(keep(db, body, caller));
}

function answer(db: Db, path: string, body: unknown, token: string | null): Promise<Answer> {
  const fields: Fields = typeof body === "object" && body !== null ? { ...body } : {};
  if (path === "/auth/v1/signup" && db.state.crowded) {
    return Promise.resolve([429, { error_code: "over_request_rate_limit" }]);
  }
  if (path === "/auth/v1/signup") return Promise.resolve([200, grant(db, addUser(db, true))]);
  if (path.includes("grant_type=pkce")) {
    return Promise.resolve([200, grant(db, addUser(db, false, 1))]);
  }
  if (path.startsWith("/auth/v1/token")) return Promise.resolve(refresh(db, fields.refresh_token));
  const access = token === null ? undefined : db.accesses.get(token);
  const user = access === undefined ? undefined : db.users.get(access.user);
  if (access === undefined || access.expired || user === undefined || user.deleted) {
    return Promise.resolve([401, { error: "auth" }]);
  }
  return game(db, path.replace("/functions/v1/jeu/", ""), fields, access.user, token ?? "");
}

/** Le `fetch` du navigateur, branché sur ce serveur. */
function fetchOf(db: Db) {
  return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = urlOf(input).replace(SERVER.url, "");
    const body: unknown = JSON.parse(typeof init?.body === "string" ? init.body : "null");
    const token = new Headers(init?.headers).get("Authorization")?.replace("Bearer ", "") ?? null;
    db.state.calls.push({ path, body });
    if (db.state.down) throw new TypeError("réseau");
    if (db.state.silent) {
      return new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("coupé", "AbortError"));
        });
      });
    }
    const [status, reply] = await answer(db, path, body, token);
    if (db.state.loseNextReply && path.includes("/jeu/")) {
      db.state.loseNextReply = false;
      throw new TypeError("réponse perdue");
    }
    return new Response(JSON.stringify(reply), { status });
  };
}

/** Le faux serveur : comptes, jetons, déménagements, et ce qu'on lui a demandé. */
export function createServer(clock: () => number) {
  const db: Db = {
    clock,
    users: new Map(),
    refreshes: new Map(),
    accesses: new Map(),
    moves: new Map(),
    state: {
      reused: [],
      down: false,
      silent: false,
      crowded: false,
      deletion: "done",
      loseNextReply: false,
      calls: [],
    },
    n: 0,
  };
  return {
    state: db.state,
    users: db.users,
    moves: db.moves,
    fetch: fetchOf(db),
    /** Un joueur qui a déjà une session ; `harvests` : ce qu'il a récolté. */
    player: (anonymous = true, harvests = 0) => {
      const granted = grant(db, addUser(db, anonymous, harvests));
      return { access: granted.access_token, refresh: granted.refresh_token };
    },
    expireAccess: (access: string) => {
      const found = db.accesses.get(access);
      if (found !== undefined) found.expired = true;
    },
    userOf: (access: string) => db.accesses.get(access)?.user,
    /** Ce qu'en dit le serveur, comme un vrai appel : 200 si la session sert encore. */
    renews: async (refreshToken: string | undefined) =>
      (await answer(db, "/auth/v1/token", { refresh_token: refreshToken }, null))[0],
    /** La purge des lignes jamais prises de plus de 30 jours. */
    purge: () => {
      for (const [code, move] of db.moves) if (move.state !== "parti") db.moves.delete(code);
    },
  };
}
