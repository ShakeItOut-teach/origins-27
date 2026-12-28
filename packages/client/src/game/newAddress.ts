/**
 * La nouvelle adresse du jeu, https://origins27.com (ADR 0132), et ce que l'appareil garde
 * pendant qu'une partie y déménage. Le déménagement lui-même est dans `newAddressMove.ts`
 * (l'ancienne adresse) et `newAddressArrive.ts` (la nouvelle).
 *
 * La session d'un joueur vit dans le stockage du navigateur, propre à chaque adresse : un
 * simple renvoi ferait repartir de zéro chaque joueur sans courriel. Le joueur qui arrive sur
 * une ancienne adresse avec une partie l'emporte donc, par un code à usage unique fait par le
 * serveur ; celui qui arrive sans partie est renvoyé tout de suite. Le voyage :
 *   1. l'ancienne adresse demande à la nouvelle l'empreinte de son appareil
 *      (`#demenagement-depuis=<ancienne adresse>`) ;
 *   2. la nouvelle tire un secret d'appareil, le garde, et renvoie son empreinte
 *      (`#demenagement-appareil=<empreinte>`) ;
 *   3. l'ancienne confie sa session au serveur pour cet appareil et part avec le code
 *      (`#demenagement=<code>`) ; la nouvelle l'échange avec son secret.
 * Le secret ne quitte jamais l'appareil d'arrivée : un code glissé dans un lien piégé ne sert
 * à personne d'autre.
 *
 * Chaque clé du stockage a un nom versionné (règle F-19), et sa lecture tolère une valeur
 * absente, abîmée, ou un stockage bloqué.
 */
import { isRecord, readSession } from "./session";
import type { Session, SessionStorage } from "./session";
import { sourceOf } from "./visit";

export const HOME_HOST = "origins27.com";
export const HOME_ORIGIN = `https://${HOME_HOST}`;
/** L'adresse d'avant, où les parties d'avant le déménagement attendent. */
export const FORMER_ORIGIN = "https://origins-27.pages.dev";
/** Les adresses d'où l'on part pour la nouvelle : l'ancienne, et la même précédée de `www.`. */
export const FORMER_HOSTS: readonly string[] = ["origins-27.pages.dev", `www.${HOME_HOST}`];

/** À l'ancienne adresse : le déménagement confié au serveur, le code et la session confiée. */
export const MOVE_KEY = "o27.demenagement.v1";
/** À l'ancienne adresse : parti chercher l'empreinte de l'appareil d'arrivée, et quand. */
export const DEPART_KEY = "o27.demenagement-depart.v1";
/** À l'ancienne adresse : le déménagement a échoué, la partie reste ; pas de relance seule. */
export const STAY_KEY = "o27.demenagement-reste.v1";
/** À la nouvelle adresse : le secret de l'appareil, et le code tant qu'il n'a pas abouti. */
export const ARRIVAL_KEY = "o27.demenagement-arrivee.v1";
/** Le verrou des onglets de la nouvelle adresse autour de l'arrivée (pas celui de la session). */
export const MOVE_LOCK = "o27.demenagement";

/** Fragment vers la nouvelle adresse : l'ancienne demande l'empreinte de l'appareil. */
export const ASK_PARAM = "demenagement-depuis";
/** Fragment vers l'ancienne adresse : l'empreinte du secret de l'appareil d'arrivée. */
export const DEVICE_PARAM = "demenagement-appareil";
/** Fragment vers la nouvelle adresse : le code, `#demenagement=<code>`. */
export const ARRIVAL_PARAM = "demenagement";
/** Fragment vers l'ancienne adresse : le code, que le serveur a annulé. */
export const CANCELLED_PARAM = "demenagement-annule";
/**
 * Fragment vers la nouvelle adresse : le code que l'ancienne renvoie quand son jeton a expiré
 * (elle ne peut plus demander au serveur ce qu'il est devenu), avec l'adresse d'où il revient.
 */
export const RETURN_PARAM = "demenagement-retour";
export const RETURN_FROM_PARAM = "demenagement-de";

/** Combien de temps un départ vers la nouvelle adresse peut durer avant d'être dit manqué. */
export const DEPART_MS = 2 * 60_000;

const CODE_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/** Ce qu'on lit de l'adresse de la page. */
export interface PageLocation {
  readonly hostname: string;
  readonly pathname: string;
  readonly search: string;
  readonly hash: string;
}

/** Un déménagement confié au serveur : le code, la session confiée, et où arriver. */
export interface PendingMove {
  readonly code: string;
  readonly session: Session;
  /** La page de la nouvelle adresse où arriver, sans fragment. */
  readonly target: string;
}

/** Un départ vers la nouvelle adresse, le temps d'en rapporter l'empreinte de l'appareil. */
export interface Departure {
  readonly at: number;
  readonly target: string;
}

/** L'arrivée, gardée par la nouvelle adresse jusqu'à son issue. */
export interface Arrival {
  /** Le secret de l'appareil : il ne quitte jamais l'appareil (seule son empreinte voyage). */
  readonly device: string;
  /** L'ancienne adresse d'où vient la partie, pour l'y ramener si elle ne peut pas venir. */
  readonly from: string;
  /** Le code reçu, tant que son issue n'est pas connue ; `null` avant. */
  readonly code: string | null;
  readonly next?: string;
}

const asCode = (value: unknown): string | null =>
  typeof value === "string" && CODE_PATTERN.test(value) ? value : null;

export function isFormerHost(hostname: string): boolean {
  return FORMER_HOSTS.includes(hostname);
}

/** Vrai si le site qui a amené le joueur est le jeu lui-même, à l'une de ses adresses. */
function fromTheGame(referrer: string): boolean {
  try {
    const host = new URL(referrer).hostname;
    return host === HOME_HOST || isFormerHost(host);
  } catch {
    // Pas une adresse : aucun site ne l'a amené.
    return false;
  }
}

/** La valeur nommée `name` dans le fragment (`#name=valeur`). */
function inHash(hash: string, name: string): string | null {
  return new URLSearchParams(hash.replace(/^#/, "")).get(name);
}

/** Le code (ou l'empreinte) nommé `name` dans le fragment, s'il en a la forme. */
export function codeIn(hash: string, name: string): string | null {
  const value = inHash(hash, name);
  return value !== null && CODE_PATTERN.test(value) ? value : null;
}

/** L'ancienne adresse qui demande l'empreinte de l'appareil, si c'en est bien une. */
export function askingHostIn(hash: string): string | null {
  const value = inHash(hash, ASK_PARAM);
  return value !== null && isFormerHost(value) ? value : null;
}

/** Un code renvoyé par l'ancienne adresse, et cette adresse. */
export interface Returned {
  readonly code: string;
  readonly from: string;
}

/** Le code renvoyé par une ancienne adresse du jeu, s'il y en a un de la bonne forme. */
export function returnedIn(hash: string): Returned | null {
  const code = codeIn(hash, RETURN_PARAM);
  const from = inHash(hash, RETURN_FROM_PARAM);
  return code !== null && from !== null && isFormerHost(from) ? { code, from } : null;
}

/** Le fragment de la page, sans ce que le déménagement y met. */
function ownHash(hash: string): string {
  return hash.includes(ARRIVAL_PARAM) ? "" : hash;
}

/**
 * La même page à la nouvelle adresse : chemin et requête gardés (`?s=` mesure la source). Sans
 * `?s=`, la source lue ici (le site qui a amené le joueur) part avec lui : elle serait perdue
 * en route. Le fragment de la page est gardé, sauf celui du déménagement.
 */
export function homeUrl(at: PageLocation, referrer: string): string {
  const query = new URLSearchParams(at.search);
  const source = fromTheGame(referrer) ? null : sourceOf(at.search, referrer, at.hostname);
  if (!query.has("s") && source !== null) query.set("s", source);
  const search = query.toString();
  return `${HOME_ORIGIN}${at.pathname}${search === "" ? "" : `?${search}`}${ownHash(at.hash)}`;
}

/** L'adresse `url`, son fragment remplacé par `name=value`. */
export function withFragment(url: string, name: string, value: string): string {
  return `${url.replace(/#.*$/, "")}#${name}=${value}`;
}

/** La demande de l'empreinte de l'appareil, faite à la nouvelle adresse. */
export function askUrl(from: string): string {
  return `${HOME_ORIGIN}/#${ASK_PARAM}=${from}`;
}

/** L'empreinte de l'appareil, rapportée à l'ancienne adresse qui l'a demandée. */
export function deviceUrl(from: string, print: string): string {
  return `https://${from}/#${DEVICE_PARAM}=${print}`;
}

/** Le code renvoyé à la nouvelle adresse `target` par l'ancienne, `from`. */
export function returnUrl(target: string, from: string, code: string): string {
  return `${withFragment(target, RETURN_PARAM, code)}&${RETURN_FROM_PARAM}=${from}`;
}

/** Le retour vers l'ancienne adresse, quand le serveur a annulé le code (il ne sert plus). */
export function backUrl(from: string, code: string): string {
  return `https://${from}/#${CANCELLED_PARAM}=${code}`;
}

/** La valeur JSON rangée sous `key`, ou `null` (absente, abîmée, ou stockage bloqué). */
export function readJson(storage: SessionStorage, key: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(storage.getItem(key) ?? "null");
    return isRecord(value) ? value : null;
  } catch {
    // Valeur abîmée ou stockage bloqué : comme rien ; elle sera remplacée à la prochaine écriture.
    return null;
  }
}

function isTarget(value: unknown): value is string {
  return typeof value === "string" && value.startsWith(`${HOME_ORIGIN}/`);
}

/** Le déménagement gardé, ou `null` s'il n'y en a pas (ou s'il est illisible). */
export function readPending(storage: SessionStorage): PendingMove | null {
  const value = readJson(storage, MOVE_KEY);
  if (value === null || typeof value.code !== "string" || !CODE_PATTERN.test(value.code)) {
    return null;
  }
  const session = readSession(value.session);
  if (session === null) return null;
  return {
    code: value.code,
    session,
    target: isTarget(value.target) ? value.target : `${HOME_ORIGIN}/`,
  };
}

export function writePending(storage: SessionStorage, pending: PendingMove): void {
  storage.setItem(MOVE_KEY, JSON.stringify(pending));
}

/** Le départ en cours, ou `null`. */
export function readDeparture(storage: SessionStorage): Departure | null {
  const value = readJson(storage, DEPART_KEY);
  if (value === null || typeof value.at !== "number" || !isTarget(value.target)) return null;
  return { at: value.at, target: value.target };
}

export function writeDeparture(storage: SessionStorage, departure: Departure | null): void {
  storage.setItem(DEPART_KEY, departure === null ? "" : JSON.stringify(departure));
}

/** L'arrivée gardée par la nouvelle adresse, ou `null`. */
export function readArrival(storage: SessionStorage): Arrival | null {
  const value = readJson(storage, ARRIVAL_KEY);
  if (value === null || typeof value.device !== "string" || !CODE_PATTERN.test(value.device)) {
    return null;
  }
  const from = typeof value.from === "string" && isFormerHost(value.from) ? value.from : null;
  if (from === null) return null;
  const next = asCode(value.next);
  const arrival = { device: value.device, from, code: asCode(value.code) };
  return next === null ? arrival : { ...arrival, next };
}

export function writeArrival(storage: SessionStorage, arrival: Arrival | null): void {
  storage.setItem(ARRIVAL_KEY, arrival === null ? "" : JSON.stringify(arrival));
}

/** Des octets en base64url, sans remplissage (la forme des codes et des empreintes). */
export function toB64url(bytes: Uint8Array): string {
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Le calcul du secret de l'appareil et de son empreinte, par `crypto` de la plateforme. */
export function deviceCrypto(crypto: Pick<Crypto, "subtle" | "getRandomValues">) {
  return {
    /** L'empreinte SHA-256 d'un texte, telle que le serveur la recalcule (`move.ts`). */
    digest: async (text: string): Promise<string> =>
      toB64url(
        new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))),
      ),
    /** Un secret neuf : 32 octets tirés au hasard. */
    secret: (): string => toB64url(crypto.getRandomValues(new Uint8Array(32))),
  };
}
