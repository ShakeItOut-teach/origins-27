/**
 * Le lien de connexion par e-mail ne s'ouvre que sur l'appareil qui l'a demandé (règle F-06,
 * décision D4 de l'ADR 0018). On suit le flux PKCE de Supabase Auth :
 *   1. avant de demander un lien, l'appareil tire un secret et le garde ; le serveur ne reçoit
 *      que son empreinte (`code_challenge`, SHA-256 en base64url, méthode `s256`) ;
 *   2. le lien ramène la page avec un code à usage unique dans l'adresse (`?code=`) ;
 *   3. seul le secret de l'appareil permet d'échanger ce code contre une session
 *      (`POST /auth/v1/token?grant_type=pkce`, `{ auth_code, code_verifier }`).
 * Une session posée telle quelle dans l'adresse (`#access_token=`) n'est jamais adoptée :
 * n'importe qui peut fabriquer une telle adresse.
 */
import { EXPIRED_CODES, readLinkReturn } from "./linkAddress";
import type { LinkArrival, PageAddress } from "./linkAddress";
import { leaveGone } from "./passageRecord";
import {
  LINK_KEY,
  LINK_LIFETIME_MS,
  PREVIOUS_KEY,
  SESSION_KEY,
  isRecord,
  loadSession,
  readSession,
  withLock,
} from "./session";
import type { Post, Session, SessionLocks, SessionStorage } from "./session";

export { LINK_LIFETIME_MS } from "./session";

const EXCHANGE_PATH = "/auth/v1/token?grant_type=pkce";

/** Ce que la demande de lien envoie au serveur, en plus de l'adresse e-mail. */
export interface LinkChallenge {
  readonly code_challenge: string;
  readonly code_challenge_method: "s256";
}

/**
 * Ce que l'appareil demande : lier son e-mail à la partie en cours, ou retrouver une partie
 * déjà liée à cette adresse.
 */
export interface LinkRequest {
  readonly purpose: "link" | "recover";
  readonly email: string;
}

/**
 * La demande en cours. L'e-mail n'y est gardé que par son empreinte (`emailHash`) : assez
 * pour reconnaître, au retour, le compte qui le porte, sans garder l'adresse en clair.
 */
interface Pending {
  readonly verifier: string;
  readonly askedAt: number;
  readonly purpose?: "link" | "recover";
  readonly emailHash?: string;
}

/** Le secret gardé sur l'appareil, s'il est lisible et encore valable à cette heure. */
function loadPending(storage: SessionStorage, now: number): Pending | "stale" | null {
  let value: unknown;
  try {
    value = JSON.parse(storage.getItem(LINK_KEY) ?? "null");
  } catch {
    // Valeur abîmée : comme s'il n'y avait aucune demande en cours.
    return null;
  }
  if (!isRecord(value)) return null;
  const { verifier, askedAt, purpose, emailHash } = value;
  if (typeof verifier !== "string" || verifier === "" || typeof askedAt !== "number") return null;
  const age = now - askedAt;
  if (age < 0 || age > LINK_LIFETIME_MS) return "stale";
  // Une demande rangée par une version d'avant ne dit pas sa nature : elle ne lie rien.
  if (purpose !== "link" || typeof emailHash !== "string") return { verifier, askedAt };
  return { verifier, askedAt, purpose, emailHash };
}

function base64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/** L'empreinte d'un secret : SHA-256, en base64url sans remplissage (RFC 7636). */
export async function challengeOf(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64url(new Uint8Array(digest));
}

/** L'empreinte d'une adresse e-mail, sans tenir compte des majuscules ni des espaces. */
function emailHashOf(email: string): Promise<string> {
  return challengeOf(email.trim().toLowerCase());
}

/**
 * Avant de demander un lien : garde le secret sur l'appareil, avec la nature de la demande,
 * et rend son empreinte. Une demande encore valable garde son secret, pour que le lien
 * d'avant serve encore. Si l'appareil refuse de garder le secret, l'erreur remonte et aucune
 * demande ne part.
 */
export async function askLink(
  storage: SessionStorage,
  now: number,
  request: LinkRequest,
): Promise<LinkChallenge> {
  const kept = loadPending(storage, now);
  const verifier =
    kept !== null && kept !== "stale"
      ? kept.verifier
      : base64url(crypto.getRandomValues(new Uint8Array(32)));
  // L'empreinte de l'e-mail ne sert qu'à « lier » : « retrouver » n'en garde aucune (C-09).
  const pending: Pending =
    request.purpose === "link"
      ? { verifier, askedAt: now, purpose: "link", emailHash: await emailHashOf(request.email) }
      : { verifier, askedAt: now, purpose: "recover" };
  storage.setItem(LINK_KEY, JSON.stringify(pending));
  return { code_challenge: await challengeOf(verifier), code_challenge_method: "s256" };
}

/** Le code d'erreur d'une réponse de Supabase Auth, ou une chaîne vide. */
export function errorCode(payload: unknown): string {
  if (!isRecord(payload)) return "";
  const code = payload.error_code ?? payload.code;
  return typeof code === "string" ? code : "";
}

export interface LinkDeps {
  readonly storage: SessionStorage;
  readonly post: Post;
  readonly now: () => number;
  /**
   * L'e-mail confirmé du compte de cet appareil, lu avec la session déjà présente ici, ou
   * `null`. Jamais une autre session.
   */
  readonly ownEmail: () => Promise<string | null>;
  readonly keep: (session: Session) => boolean;
  readonly take: (session: Session) => void;
  readonly locks?: SessionLocks | undefined;
}

/**
 * Le lien « lier mon e-mail » lie l'adresse dès qu'il est ouvert ; seul l'échange qui suit
 * expire vite. Si le compte de cet appareil porte maintenant l'e-mail demandé, il est lié.
 */
async function linkedAnyway(deps: LinkDeps, pending: Pending): Promise<boolean> {
  if (pending.purpose !== "link" || pending.emailHash === undefined) return false;
  // Sans réponse sur le compte, on ne prétend rien : le lien est dit expiré.
  const own = await deps.ownEmail().catch(() => null);
  if (own === null || (await emailHashOf(own)) !== pending.emailHash) return false;
  deps.storage.setItem(LINK_KEY, "");
  return true;
}

/** Range la session ouverte ; celle d'avant est gardée pour y amener la partie en cours. */
function adopt({ storage, keep, take }: LinkDeps, opened: Session): void {
  const before = storage.getItem(SESSION_KEY);
  if (before !== null && before !== "") {
    const waiting = loadSession(storage, PREVIOUS_KEY);
    if (waiting !== null && !keep(waiting)) throw new Error("partie en attente non rangée");
    storage.setItem(PREVIOUS_KEY, before);
  }
  take(opened);
  leaveGone(storage);
}

/**
 * Au chargement de la page : si l'adresse revient d'un lien demandé ici, échange le code
 * contre la session du compte, avec le secret de l'appareil, puis oublie ce secret. Sinon,
 * rien ne change sur l'appareil. Une panne du serveur lève une erreur : le code reste dans
 * l'adresse et le secret sur l'appareil, pour réessayer.
 */
export async function openLink(deps: LinkDeps, address: PageAddress): Promise<LinkArrival> {
  const back = readLinkReturn(address);
  if (back.kind === "none") return "none";
  if (back.kind === "refused") return back.expired ? "expired" : "notHere";
  const pending = loadPending(deps.storage, deps.now());
  if (pending === null) return "notHere";
  if (pending === "stale") {
    deps.storage.setItem(LINK_KEY, "");
    return "expired";
  }

  const body = { auth_code: back.code, code_verifier: pending.verifier };
  const reply = await deps.post(EXCHANGE_PATH, body, null);
  if (reply.status === 429 || reply.status >= 500) throw new Error("échange indisponible");
  const payload: unknown = await reply.json().catch(() => null);
  if (!reply.ok && !EXPIRED_CODES.has(errorCode(payload))) return "notHere";
  if (!reply.ok) return (await linkedAnyway(deps, pending)) ? "linked" : "expired";
  const session = readSession(payload);
  if (session === null) throw new Error("réponse illisible");
  deps.storage.setItem(LINK_KEY, "");
  await withLock(deps.locks, () => {
    adopt(deps, session);
    return Promise.resolve();
  });
  return "opened";
}
