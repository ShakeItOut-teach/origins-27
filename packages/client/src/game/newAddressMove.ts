/**
 * Le déménagement d'une partie vers la nouvelle adresse du jeu (ADR 0132), à l'ancienne adresse,
 * avant que le jeu ne s'ouvre (`leaveFormer`) :
 *   - sans partie, on part tout de suite ;
 *   - avec une partie, on va d'abord chercher l'empreinte de l'appareil d'arrivée, puis on
 *     confie la session au serveur pour cet appareil et on part avec le code ;
 *   - revenu après un départ, on demande au serveur ce qu'est devenu le code.
 * Un code est pris OU repris, jamais les deux (le serveur en décide) : la session ne sert
 * jamais aux deux adresses à la fois. Une partie dont le déménagement échoue reste ici, intacte.
 * Tout se passe sous le verrou de la session : un seul onglet à la fois, et chacun relit ce que
 * l'autre a laissé.
 */
import {
  ARRIVAL_PARAM,
  CANCELLED_PARAM,
  DEPART_MS,
  DEVICE_PARAM,
  GONE_PARAM,
  MOVE_KEY,
  STAY_KEY,
  askUrl,
  codeIn,
  homeUrl,
  readDeparture,
  readPending,
  returnUrl,
  withFragment,
  writeDeparture,
  writePending,
} from "./newAddress";
import { openKeptHere } from "./keptGames";
import type { Departure, PageLocation, PendingMove } from "./newAddress";
import {
  REFRESH_PATH,
  SESSION_KEY,
  SESSION_LOCK,
  isRecord,
  loadSession,
  readSession,
} from "./session";
import type { Post, SessionLocks, SessionStorage } from "./session";

export const MOVE_PATH = "/functions/v1/jeu/demenagement";
/** La valeur de `STAY_KEY` quand la partie reste ici. */
const STAYING = "1";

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

export interface FormerDeps {
  readonly storage: SessionStorage;
  readonly post: Post;
  readonly locks?: SessionLocks | undefined;
  readonly at: PageLocation;
  readonly referrer: string;
  readonly now: () => number;
  /** Juste avant de partir : désabonner les notifications de cet appareil, si possible. */
  readonly beforeLeave?: ((access: string) => Promise<void>) | undefined;
}

const STAY: FormerOutcome = { kind: "stay" };
const UNREACHABLE: FormerOutcome = { kind: "unreachable" };
const go = (url: string): FormerOutcome => ({ kind: "go", url });

async function statusOf(reply: Response): Promise<string | null> {
  const body: unknown = await reply.json();
  return isRecord(body) && typeof body.status === "string" ? body.status : null;
}

/** L'ancienne adresse reprend la session qu'elle avait confiée : jamais partie, elle est à elle. */
function restore(storage: SessionStorage, pending: PendingMove): FormerOutcome {
  storage.setItem(SESSION_KEY, JSON.stringify(pending.session));
  storage.setItem(MOVE_KEY, "");
  storage.setItem(STAY_KEY, STAYING);
  return STAY;
}

function leaveOrStay(storage: SessionStorage, target: string): FormerOutcome {
  if (!openKeptHere(storage)) return go(target);
  storage.setItem(STAY_KEY, STAYING);
  return STAY;
}

function follow(storage: SessionStorage, pending: PendingMove): FormerOutcome {
  storage.setItem(SESSION_KEY, "");
  storage.setItem(MOVE_KEY, "");
  return leaveOrStay(storage, pending.target);
}

/**
 * Revenu à l'ancienne adresse après un départ : le serveur dit où est la partie. Le
 * déménagement gardé n'est effacé que sur une issue sûre : partie, ou gardée ici.
 */
async function checkPending(deps: FormerDeps, pending: PendingMove): Promise<FormerOutcome> {
  const arrival = withFragment(pending.target, ARRIVAL_PARAM, pending.code);
  let reply: Response;
  try {
    reply = await deps.post(MOVE_PATH, { reprendre: pending.code }, pending.session.access);
  } catch {
    // Pas de réseau : rien n'est décidé, on reposera la question.
    return UNREACHABLE;
  }
  // Le jeton confié a expiré : seule la nouvelle adresse peut encore demander, même sans le
  // secret de l'appareil (règle F-06). Si elle a rapporté ce code annulé par le serveur, la
  // session n'est jamais partie.
  if (reply.status === 401) {
    const back = codeIn(deps.at.hash, CANCELLED_PARAM);
    if (back === pending.code) return restore(deps.storage, pending);
    const gone = codeIn(deps.at.hash, GONE_PARAM);
    if (gone === pending.code) return follow(deps.storage, pending);
    return go(returnUrl(pending.target, deps.at.hostname, pending.code));
  }
  const status = reply.ok ? await statusOf(reply).catch(() => null) : null;
  // Gardé ici, ou inconnu : un code pris reste connu tant que le compte existe, donc jamais pris.
  if (status === "kept" || status === "unknown") return restore(deps.storage, pending);
  if (status === "gone") return follow(deps.storage, pending);
  if (status === "waiting") return go(arrival);
  return UNREACHABLE;
}

/** Le code du serveur, s'il a la bonne forme. */
async function codeOf(reply: Response): Promise<string | null> {
  if (!reply.ok) return null;
  const body: unknown = await reply.json();
  const code = isRecord(body) ? body.code : null;
  return typeof code === "string" && codeIn(`#c=${code}`, "c") !== null ? code : null;
}

/**
 * L'empreinte de l'appareil d'arrivée est là : confier la partie au serveur pour cet appareil
 * et partir avec le code. Un échec laisse la session en place, et on réessaiera.
 */
async function handOff(
  deps: FormerDeps,
  departure: Departure,
  device: string,
): Promise<FormerOutcome> {
  const { storage, post } = deps;
  writeDeparture(storage, null);
  const stored = loadSession(storage, SESSION_KEY);
  if (stored === null) return go(departure.target);
  const renewed = await post(REFRESH_PATH, { refresh_token: stored.refresh }, null);
  // Session refusée : le jeu le dit lui-même et propose de la retrouver.
  if (renewed.status === 400 || renewed.status === 401) return { kind: "play" };
  const fresh = renewed.ok ? readSession(await renewed.json()) : null;
  if (fresh === null) return STAY;
  storage.setItem(SESSION_KEY, JSON.stringify(fresh));
  const reply = await post(MOVE_PATH, { donner: fresh.refresh, appareil: device }, fresh.access);
  const code = await codeOf(reply);
  if (code === null) return STAY;
  // Le déménagement est gardé AVANT que la session ne soit oubliée : rien ne se perd en route.
  writePending(storage, { code, session: fresh, target: departure.target });
  storage.setItem(SESSION_KEY, "");
  // Les notifications de cette adresse se taisent : la nouvelle aura les siennes.
  await deps.beforeLeave?.(fresh.access).catch(() => undefined);
  return go(withFragment(departure.target, ARRIVAL_PARAM, code));
}

/** Sous le verrou : ce que la page doit faire, relu dans le stockage de l'appareil. */
async function decide(deps: FormerDeps): Promise<FormerOutcome> {
  const { storage, at } = deps;
  const pending = readPending(storage);
  if (pending !== null) return checkPending(deps, pending);
  if (loadSession(storage, SESSION_KEY) === null)
    return leaveOrStay(storage, homeUrl(at, deps.referrer));
  if (storage.getItem(STAY_KEY) === STAYING) return STAY;
  const departure = readDeparture(storage);
  const device = codeIn(at.hash, DEVICE_PARAM);
  if (departure !== null && device !== null) return handOff(deps, departure, device);
  if (departure !== null && deps.now() - departure.at > DEPART_MS) {
    // Parti chercher l'appareil d'arrivée, jamais revenu : on reste, le joueur relancera.
    writeDeparture(storage, null);
    storage.setItem(STAY_KEY, STAYING);
    return STAY;
  }
  // Un autre onglet est déjà parti : on le suit, la nouvelle adresse rendra la même empreinte.
  if (departure === null) {
    writeDeparture(storage, { at: deps.now(), target: homeUrl(at, deps.referrer) });
  }
  return go(askUrl(at.hostname));
}

/** À l'ancienne adresse, avant que le jeu ne s'ouvre. Une panne laisse la partie ici. */
export function leaveFormer(deps: FormerDeps): Promise<FormerOutcome> {
  const run = (): Promise<FormerOutcome> => decide(deps).catch((): FormerOutcome => STAY);
  // Un seul onglet à la fois touche à la session (le verrou de `session.ts`).
  return deps.locks === undefined ? run() : deps.locks.request(SESSION_LOCK, run);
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
