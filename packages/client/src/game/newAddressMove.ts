/**
 * Le déménagement d'une partie vers la nouvelle adresse du jeu (ADR 0132), avant que le jeu ne
 * s'ouvre :
 *   - à l'ancienne adresse (`leaveFormer`) : sans partie, on part tout de suite ; avec une
 *     partie, on la confie au serveur contre un code, et on part avec le code dans le fragment ;
 *     revenu après un départ, on demande au serveur ce qu'il est devenu ;
 *   - à la nouvelle adresse (`arriveHome`) : le code est échangé contre la session.
 * Un code est pris OU repris, jamais les deux (le serveur en décide) : la session ne sert
 * jamais aux deux adresses à la fois. Une partie dont le déménagement échoue reste à
 * l'ancienne adresse, intacte.
 */
import {
  ARRIVAL_PARAM,
  CANCELLED_PARAM,
  MOVE_KEY,
  STAY_KEY,
  backUrl,
  codeIn,
  homeUrl,
  readPending,
  writePending,
} from "./newAddress";
import type { PageLocation, PendingMove } from "./newAddress";
import {
  REFRESH_PATH,
  SESSION_KEY,
  createSessionKeeper,
  isRecord,
  loadSession,
  readSession,
} from "./session";
import type { Post, Session, SessionLocks, SessionStorage } from "./session";
import { SAVE_KEY } from "./store";

const MOVE_PATH = "/functions/v1/jeu/demenagement";
const LOCK_NAME = "o27.session";

/** Ce que l'ancienne adresse décide. */
export type FormerOutcome =
  /** Partir maintenant pour cette adresse ; le jeu ne s'ouvre pas ici. */
  | { readonly kind: "go"; readonly url: string }
  /** Jouer ici, sans rien dire (la session est perdue : le jeu le dira lui-même). */
  | { readonly kind: "play" }
  /** Jouer ici : la partie n'a pas déménagé, la fenêtre le dit et propose de réessayer. */
  | { readonly kind: "stay" }
  /** Le serveur n'a pas répondu : on ne sait pas encore où est la partie, rien ne s'ouvre. */
  | { readonly kind: "unreachable" };

/** Ce que la nouvelle adresse a obtenu. */
export type HomeOutcome =
  | { readonly kind: "none" }
  | { readonly kind: "moved" }
  | {
      readonly kind: "failed";
      readonly reason: "conflict" | "expired" | "network";
      /** Le retour vers l'ancienne adresse, quand le serveur a annulé le code. */
      readonly back: string | null;
    };

export interface FormerDeps {
  readonly storage: SessionStorage;
  readonly post: Post;
  readonly locks?: SessionLocks | undefined;
  readonly at: PageLocation;
  readonly referrer: string;
  /** Juste avant de partir : désabonner les notifications de cet appareil, si possible. */
  readonly beforeLeave?: ((access: string) => Promise<void>) | undefined;
}

export interface HomeDeps {
  readonly storage: SessionStorage & Pick<Storage, "removeItem">;
  readonly post: Post;
  readonly locks?: SessionLocks | undefined;
}

async function statusOf(reply: Response): Promise<string | null> {
  const body: unknown = await reply.json();
  return isRecord(body) && typeof body.status === "string" ? body.status : null;
}

/** L'ancienne adresse reprend la session qu'elle avait confiée : jamais partie, elle est à elle. */
function restore(storage: SessionStorage, pending: PendingMove): FormerOutcome {
  storage.setItem(SESSION_KEY, JSON.stringify(pending.session));
  storage.setItem(MOVE_KEY, "");
  storage.setItem(STAY_KEY, "1");
  return { kind: "stay" };
}

/** Partir : la session d'ici ne doit plus servir, elle est peut-être déjà ailleurs. */
function leave(storage: SessionStorage, url: string, keepPending: boolean): FormerOutcome {
  storage.setItem(SESSION_KEY, "");
  if (!keepPending) storage.setItem(MOVE_KEY, "");
  return { kind: "go", url };
}

/** Revenu à l'ancienne adresse après un départ : le serveur dit où est la partie. */
async function checkPending(deps: FormerDeps, pending: PendingMove): Promise<FormerOutcome> {
  const { storage, at, referrer } = deps;
  const arrival = homeUrl(at, referrer, `${ARRIVAL_PARAM}=${pending.code}`);
  let reply: Response;
  try {
    reply = await deps.post(MOVE_PATH, { reprendre: pending.code }, pending.session.access);
  } catch {
    // Pas de réseau : rien n'est décidé, on reposera la question.
    return { kind: "unreachable" };
  }
  // Le jeton confié a expiré : seule la nouvelle adresse peut encore demander. Si elle a
  // rapporté ce code annulé par le serveur, la session n'est jamais partie.
  if (reply.status === 401) {
    const back = codeIn(at.hash, CANCELLED_PARAM);
    return back === pending.code ? restore(storage, pending) : leave(storage, arrival, true);
  }
  const status = reply.ok ? await statusOf(reply).catch(() => null) : null;
  if (status === null) return { kind: "unreachable" };
  if (status === "kept") return restore(storage, pending);
  if (status === "waiting") return leave(storage, arrival, true);
  return leave(storage, homeUrl(at, referrer), false);
}

/** Le code du serveur, s'il a la bonne forme. */
async function codeOf(reply: Response): Promise<string | null> {
  if (!reply.ok) return null;
  const body: unknown = await reply.json();
  const code = isRecord(body) ? body.code : null;
  return typeof code === "string" && codeIn(`#c=${code}`, "c") !== null ? code : null;
}

/** Confier la partie au serveur et partir avec le code. Un échec laisse tout en place. */
async function handOff(deps: FormerDeps): Promise<FormerOutcome> {
  const { storage, post } = deps;
  const stored = loadSession(storage, SESSION_KEY);
  if (stored === null) return leave(storage, homeUrl(deps.at, deps.referrer), false);
  const renewed = await post(REFRESH_PATH, { refresh_token: stored.refresh }, null);
  // Session refusée : le jeu le dit lui-même et propose de la retrouver.
  if (renewed.status === 400 || renewed.status === 401) return { kind: "play" };
  const fresh: Session | null = renewed.ok ? readSession(await renewed.json()) : null;
  if (fresh === null) return { kind: "stay" };
  storage.setItem(SESSION_KEY, JSON.stringify(fresh));
  const code = await codeOf(await post(MOVE_PATH, { donner: fresh.refresh }, fresh.access));
  if (code === null) return { kind: "stay" };
  writePending(storage, { code, session: fresh });
  storage.setItem(STAY_KEY, "");
  const outcome = leave(storage, homeUrl(deps.at, deps.referrer, `${ARRIVAL_PARAM}=${code}`), true);
  // Les notifications de cette adresse se taisent : la nouvelle aura les siennes.
  await deps.beforeLeave?.(fresh.access).catch(() => undefined);
  return outcome;
}

/** À l'ancienne adresse, avant que le jeu ne s'ouvre. */
export async function leaveFormer(deps: FormerDeps): Promise<FormerOutcome> {
  const pending = readPending(deps.storage);
  if (pending !== null) return checkPending(deps, pending);
  if (loadSession(deps.storage, SESSION_KEY) === null) {
    return leave(deps.storage, homeUrl(deps.at, deps.referrer), false);
  }
  if (deps.storage.getItem(STAY_KEY) === "1") return { kind: "stay" };
  const run = (): Promise<FormerOutcome> =>
    handOff(deps).catch((): FormerOutcome => ({ kind: "stay" }));
  // Un seul onglet à la fois touche à la session (le même verrou que `session.ts`).
  return deps.locks === undefined ? run() : deps.locks.request(LOCK_NAME, run);
}

/** La réponse de `prendre`, avec le jeton qui l'a demandée. */
async function take(
  deps: HomeDeps,
  code: string,
): Promise<{ readonly reply: Response; readonly token: string }> {
  const keeper = createSessionKeeper({ storage: deps.storage, post: deps.post, locks: deps.locks });
  const current = keeper.current() ?? (await keeper.renew());
  const reply = await deps.post(MOVE_PATH, { prendre: code }, current.access);
  if (reply.status !== 401) return { reply, token: current.access };
  const renewed = await keeper.renew();
  return {
    reply: await deps.post(MOVE_PATH, { prendre: code }, renewed.access),
    token: renewed.access,
  };
}

/** La session reçue devient celle de l'appareil ; le compte d'ici, vide, s'en va. */
async function settle(deps: HomeDeps, session: unknown, token: string): Promise<HomeOutcome> {
  const moved = readSession(session);
  if (moved === null) return { kind: "failed", reason: "network", back: null };
  deps.storage.setItem(SESSION_KEY, JSON.stringify(moved));
  // La partie gardée sur l'appareil était celle du compte d'ici : elle attend celle du serveur.
  deps.storage.removeItem(SAVE_KEY);
  // Le serveur a vérifié que ce compte n'avait rien (ni courriel, ni récolte). S'il reste, il
  // garde une place dans un monde : on le supprime, et un échec n'est qu'un compte vide de plus.
  await deps.post("/functions/v1/jeu/supprimer", { confirm: true }, token).catch(() => undefined);
  return { kind: "moved" };
}

/** À la nouvelle adresse, avec le code apporté par le fragment (déjà effacé de l'adresse). */
export async function arriveHome(deps: HomeDeps, code: string): Promise<HomeOutcome> {
  const network: HomeOutcome = { kind: "failed", reason: "network", back: null };
  try {
    const { reply, token } = await take(deps, code);
    if (!reply.ok) return network;
    const body: unknown = await reply.json();
    const status = isRecord(body) ? body.status : null;
    if (status === "moved" && isRecord(body)) return await settle(deps, body.session, token);
    if (status === "same") return { kind: "moved" };
    if (status === "conflict") return { kind: "failed", reason: "conflict", back: backUrl(code) };
    if (status === "expired" || status === "cancelled") {
      return { kind: "failed", reason: "expired", back: backUrl(code) };
    }
    return { kind: "none" };
  } catch {
    // Pas de réseau, ou une réponse illisible : la fenêtre propose de réessayer.
    return network;
  }
}

/** L'abonnement aux notifications de cet appareil, tel que le navigateur le donne. */
export interface PushHandle {
  readonly endpoint: string;
  readonly unsubscribe: () => Promise<boolean>;
}

/**
 * Avant de partir, l'ancienne adresse fait taire les notifications de cet appareil, chez le
 * serveur puis chez le navigateur : sans cela, l'appareil les recevrait deux fois une fois
 * rallumées à la nouvelle adresse. Sans programme de mise en réserve, rien à faire.
 */
export async function silencePush(
  find: () => Promise<PushHandle | null>,
  post: Post,
  access: string,
): Promise<void> {
  const found = await find();
  if (found === null) return;
  await post(
    "/functions/v1/jeu/notifications",
    { action: "unsubscribe", endpoint: found.endpoint },
    access,
  );
  await found.unsubscribe();
}
