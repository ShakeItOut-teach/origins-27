/**
 * La nouvelle adresse du jeu, https://origins27.com (ADR 0132), et ce que l'appareil garde
 * pendant qu'une partie y déménage. Le déménagement lui-même est dans `newAddressMove.ts`.
 *
 * La session d'un joueur vit dans le stockage du navigateur, propre à chaque adresse : un
 * simple renvoi ferait repartir de zéro chaque joueur sans courriel. Le joueur qui arrive sur
 * une ancienne adresse avec une partie l'emporte donc, par un code à usage unique fait par le
 * serveur ; celui qui arrive sans partie est renvoyé tout de suite.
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

/** Le déménagement en cours, gardé par l'ancienne adresse : le code et la session confiée. */
export const MOVE_KEY = "o27.demenagement.v1";
/** Le déménagement a échoué et la partie est restée ici : on ne le relance pas tout seul. */
export const STAY_KEY = "o27.demenagement.reste";

/** Le code apporté à la nouvelle adresse, dans le fragment : `#demenagement=<code>`. */
export const ARRIVAL_PARAM = "demenagement";
/** Le code rapporté à l'ancienne adresse quand le serveur l'a annulé. */
export const CANCELLED_PARAM = "demenagement-annule";

const CODE_PATTERN = /^[A-Za-z0-9_-]{43}$/;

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

/** Ce qu'on lit de l'adresse de la page. */
export interface PageLocation {
  readonly hostname: string;
  readonly pathname: string;
  readonly search: string;
  readonly hash: string;
}

/** Un déménagement gardé par l'ancienne adresse. */
export interface PendingMove {
  readonly code: string;
  readonly session: Session;
}

export function isFormerHost(hostname: string): boolean {
  return FORMER_HOSTS.includes(hostname);
}

/** Le code nommé `name` dans le fragment (`#name=code`), s'il a la forme d'un code. */
export function codeIn(hash: string, name: string): string | null {
  const value = new URLSearchParams(hash.replace(/^#/, "")).get(name);
  return value !== null && CODE_PATTERN.test(value) ? value : null;
}

/** Le fragment de la page, sans ce que le déménagement y met. */
function ownHash(hash: string): string {
  return hash.includes(ARRIVAL_PARAM) ? "" : hash;
}

/**
 * La même page à la nouvelle adresse : chemin et requête gardés (`?s=` mesure la source). Sans
 * `?s=`, la source lue ici (le site qui a amené le joueur) part avec lui : elle serait perdue
 * en route. Un fragment donné remplace celui de la page.
 */
export function homeUrl(at: PageLocation, referrer: string, fragment?: string): string {
  const query = new URLSearchParams(at.search);
  const source = fromTheGame(referrer) ? null : sourceOf(at.search, referrer, at.hostname);
  if (!query.has("s") && source !== null) query.set("s", source);
  const search = query.toString();
  const hash = fragment === undefined ? ownHash(at.hash) : `#${fragment}`;
  return `${HOME_ORIGIN}${at.pathname}${search === "" ? "" : `?${search}`}${hash}`;
}

/** Le retour vers l'ancienne adresse, quand le serveur a annulé le code (il ne sert plus). */
export function backUrl(code: string): string {
  return `${FORMER_ORIGIN}/#${CANCELLED_PARAM}=${code}`;
}

/** Le déménagement gardé, ou `null` s'il n'y en a pas (ou s'il est illisible). */
export function readPending(storage: SessionStorage): PendingMove | null {
  try {
    const value: unknown = JSON.parse(storage.getItem(MOVE_KEY) ?? "null");
    if (!isRecord(value) || typeof value.code !== "string" || !CODE_PATTERN.test(value.code)) {
      return null;
    }
    const session = readSession(value.session);
    return session === null ? null : { code: value.code, session };
  } catch {
    // Valeur abîmée : comme aucun déménagement ; elle sera remplacée au prochain.
    return null;
  }
}

export function writePending(storage: SessionStorage, pending: PendingMove): void {
  storage.setItem(MOVE_KEY, JSON.stringify(pending));
}
