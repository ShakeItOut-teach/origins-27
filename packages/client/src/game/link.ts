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
import { PREVIOUS_KEY, SESSION_KEY, isRecord, readSession } from "./session";
import type { Post, SessionStorage } from "./session";

/** Le secret de la dernière demande de lien faite sur cet appareil. */
export const LINK_KEY = "o27.lien.v1";
/** Passé ce délai, le secret ne sert plus : le joueur redemande un lien. */
export const LINK_LIFETIME_MS = 60 * 60 * 1000;

const EXCHANGE_PATH = "/auth/v1/token?grant_type=pkce";

/** Ce que l'adresse de la page dit au retour d'un lien. */
export interface PageAddress {
  /** La partie `?…` de l'adresse. */
  readonly search: string;
  /** La partie `#…` de l'adresse. */
  readonly hash: string;
}

/**
 * Ce qu'a donné le retour d'un lien : pas de lien, session ouverte, lien qui n'a pas été
 * demandé ici (ou qui ne vaut rien), lien expiré, ou panne pendant l'échange.
 */
export type LinkArrival = "none" | "opened" | "notHere" | "expired" | "failed";

/** Ce que la demande de lien envoie au serveur, en plus de l'adresse e-mail. */
export interface LinkChallenge {
  readonly code_challenge: string;
  readonly code_challenge_method: "s256";
}

interface Pending {
  readonly verifier: string;
  readonly askedAt: number;
}

type LinkReturn =
  | { readonly kind: "none" }
  | { readonly kind: "code"; readonly code: string }
  | { readonly kind: "refused"; readonly expired: boolean };

const EXPIRED_CODES = new Set(["otp_expired", "flow_state_expired"]);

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
  const { verifier, askedAt } = value;
  if (typeof verifier !== "string" || verifier === "" || typeof askedAt !== "number") return null;
  const age = now - askedAt;
  return age < 0 || age > LINK_LIFETIME_MS ? "stale" : { verifier, askedAt };
}

/**
 * Avant de demander un lien : garde le secret sur l'appareil et rend son empreinte. Une
 * demande encore valable garde son secret, pour que le lien d'avant serve encore. Si
 * l'appareil refuse de garder le secret, l'erreur remonte et aucune demande ne part.
 */
export async function askLink(storage: SessionStorage, now: number): Promise<LinkChallenge> {
  const kept = loadPending(storage, now);
  const verifier =
    kept !== null && kept !== "stale"
      ? kept.verifier
      : base64url(crypto.getRandomValues(new Uint8Array(32)));
  storage.setItem(LINK_KEY, JSON.stringify({ verifier, askedAt: now } satisfies Pending));
  return { code_challenge: await challengeOf(verifier), code_challenge_method: "s256" };
}

/** Ce que dit l'adresse de la page : un code, une erreur de Supabase, une session forgée. */
function readLinkReturn(address: PageAddress): LinkReturn {
  const query = new URLSearchParams(address.search);
  const fragment = new URLSearchParams(address.hash.replace(/^#/, ""));
  const error = query.get("error_code") ?? fragment.get("error_code");
  if (error !== null || query.has("error") || fragment.has("error")) {
    return { kind: "refused", expired: error !== null && EXPIRED_CODES.has(error) };
  }
  const code = query.get("code");
  if (code !== null && code !== "") return { kind: "code", code };
  // Une session posée dans l'adresse : jamais adoptée, quelle qu'en soit l'origine.
  if (fragment.has("access_token")) return { kind: "refused", expired: false };
  return { kind: "none" };
}

/** Vrai si l'adresse porte quelque chose d'un lien : elle sera nettoyée. */
export function isLinkReturn(address: PageAddress): boolean {
  return readLinkReturn(address).kind !== "none";
}

/**
 * Vrai si la page revient d'un lien que cet appareil attend encore : la session va changer,
 * et la partie affichée doit attendre celle du serveur.
 */
export function expectsSession(
  address: PageAddress,
  storage: SessionStorage,
  now: number,
): boolean {
  const pending = loadPending(storage, now);
  return readLinkReturn(address).kind === "code" && pending !== null && pending !== "stale";
}

function errorCode(payload: unknown): string {
  if (!isRecord(payload)) return "";
  const code = payload.error_code ?? payload.code;
  return typeof code === "string" ? code : "";
}

export interface LinkDeps {
  readonly storage: SessionStorage;
  readonly post: Post;
  readonly now: () => number;
}

/** Range la session ouverte ; celle d'avant est gardée pour y amener la partie en cours. */
function adopt(storage: SessionStorage, access: string, refresh: string): void {
  const before = storage.getItem(SESSION_KEY);
  if (before !== null && before !== "") storage.setItem(PREVIOUS_KEY, before);
  storage.setItem(SESSION_KEY, JSON.stringify({ access, refresh }));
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
  if (pending === "stale") return "expired";

  const body = { auth_code: back.code, code_verifier: pending.verifier };
  const reply = await deps.post(EXCHANGE_PATH, body, null);
  if (reply.status === 429 || reply.status >= 500) throw new Error("échange indisponible");
  const payload: unknown = await reply.json().catch(() => null);
  if (!reply.ok) return EXPIRED_CODES.has(errorCode(payload)) ? "expired" : "notHere";
  const session = readSession(payload);
  if (session === null) throw new Error("réponse illisible");
  deps.storage.setItem(LINK_KEY, "");
  adopt(deps.storage, session.access, session.refresh);
  return "opened";
}
