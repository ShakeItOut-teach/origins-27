/**
 * La session du joueur : la lire sur l'appareil, l'y ranger, la renouveler.
 * Le joueur ne remplit rien : à sa première visite il reçoit un compte anonyme, gardé sur
 * l'appareil.
 */

import { noteGesture } from "./gestures";

export const SESSION_KEY = "o27.session.v1";
/** La session anonyme d'avant la connexion à un compte : sa partie doit suivre le joueur. */
export const PREVIOUS_KEY = "o27.session.precedente";
/** Le secret de la dernière demande de lien faite sur cet appareil (voir `link.ts`). */
export const LINK_KEY = "o27.lien.v1";
/** Passé ce délai, le secret ne sert plus : le joueur redemande un lien. */
export const LINK_LIFETIME_MS = 60 * 60 * 1000;

export type SessionStorage = Pick<Storage, "getItem" | "setItem">;

export interface Session {
  readonly access: string;
  readonly refresh: string;
}

/** Un appel `POST` au serveur, avec ou sans le jeton du joueur. */
export type Post = (path: string, body: unknown, token: string | null) => Promise<Response>;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function readSession(value: unknown): Session | null {
  if (!isRecord(value)) return null;
  const access = value.access_token ?? value.access;
  const refresh = value.refresh_token ?? value.refresh;
  return typeof access === "string" && typeof refresh === "string" ? { access, refresh } : null;
}

function playerOf({ access }: Session): string | null {
  try {
    const part = (access.split(".")[1] ?? "").replace(/-/g, "+").replace(/_/g, "/");
    const claims: unknown = JSON.parse(atob(part));
    return isRecord(claims) && typeof claims.sub === "string" ? claims.sub : null;
  } catch {
    return null;
  }
}

function isOtherPlayer(one: Session, other: Session): boolean {
  const [player, known] = [playerOf(one), playerOf(other)];
  return player !== null && known !== null && player !== known;
}

export function isSamePlayer(one: Session, other: Session): boolean {
  return playerOf(one) === null || playerOf(other) === null
    ? one.refresh === other.refresh
    : !isOtherPlayer(one, other);
}

/** La session rangée sous cette clé, ou `null` si elle est absente ou illisible. */
export function loadSession(storage: Pick<Storage, "getItem">, key: string): Session | null {
  try {
    return readSession(JSON.parse(storage.getItem(key) ?? "null"));
  } catch {
    return null;
  }
}

/** Vrai si la demande gardée est lisible et encore valable à cette heure. */
function isFreshLink(kept: string, now: number): boolean {
  try {
    const value: unknown = JSON.parse(kept);
    const askedAt = isRecord(value) ? value.askedAt : null;
    const age = typeof askedAt === "number" ? now - askedAt : -1;
    return age >= 0 && age <= LINK_LIFETIME_MS;
  } catch {
    // Valeur abîmée : elle compte comme périmée, donc effacée.
    return false;
  }
}

/**
 * Un secret de lien périmé ou abîmé n'a plus rien à faire sur l'appareil : il est effacé
 * (règle C-09). Un secret encore valable reste, pour que le lien demandé serve. Rend faux si
 * l'appareil a refusé son stockage.
 */
export function dropStaleLink(storage: SessionStorage, now: number): boolean {
  try {
    const kept = storage.getItem(LINK_KEY);
    if (kept !== null && kept !== "" && !isFreshLink(kept, now)) storage.setItem(LINK_KEY, "");
    return true;
  } catch {
    // Stockage refusé : l'échec est rendu à l'appelant, et le jeu s'ouvre quand même ;
    // l'effacement sera retenté au prochain chargement.
    return false;
  }
}

/** Un verrou partagé par les onglets de l'appareil (`navigator.locks`) : un seul à la fois. */
export interface SessionLocks {
  readonly request: <T>(name: string, run: () => Promise<T>) => Promise<T>;
}

/** Prévient quand un autre onglet change le stockage de l'appareil (événement `storage`). */
export type StorageWatch = (listener: (key: string | null) => void) => unknown;

/** La session existait, mais le serveur n'en veut plus : le joueur doit choisir quoi faire. */
export class SessionLostError extends Error {
  constructor() {
    super("session perdue");
    this.name = "SessionLostError";
  }
}

export class AccountsFullError extends Error {
  constructor() {
    super("trop de comptes créés depuis cette adresse");
    this.name = "AccountsFullError";
  }
}

export interface SessionStatus {
  /** Vrai quand la session de l'appareil a été refusée et qu'aucun onglet n'en a de neuve. */
  readonly lost: () => boolean;
  readonly crowded: () => boolean;
  readonly subscribe: (listener: () => void) => () => void;
  /**
   * Le joueur choisit une nouvelle partie : l'appareil oublie la session refusée. Rien ne
   * part avant le rechargement de la page, qui fera la première visite d'un compte neuf.
   */
  readonly startOver: () => void;
}

export interface SessionKeeper {
  /**
   * La session rangée sur l'appareil, relue à chaque fois, ou `null` s'il n'y en a pas.
   * Tant que la session est perdue, refuse tout de suite (`SessionLostError`) : aucun appel
   * ne part avec un jeton que le serveur a refusé.
   */
  readonly current: () => Session | null;
  /** Ouvre ou renouvelle la session ; deux demandes en même temps n'en font qu'une. */
  readonly renew: () => Promise<Session>;
  readonly held: () => Session | null;
  readonly take: (next: Session) => void;
  /** Le compte n'existe plus : l'appareil oublie sa session. */
  readonly forget: () => Session | null;
  readonly status: SessionStatus;
}

export interface KeeperDeps {
  readonly storage: SessionStorage;
  readonly post: Post;
  readonly locks?: SessionLocks | undefined;
  readonly watch?: StorageWatch | undefined;
  readonly onOtherPlayer?: (() => void) | undefined;
  readonly isAway?: () => boolean;
}

/** Le verrou des onglets autour de la session : un seul onglet à la fois la renouvelle ou la change. */
export const SESSION_LOCK = "o27.session";
export const PREVIOUS_LOCK = "o27.session.precedente";
/** Le chemin qui renouvelle une session avec son jeton de renouvellement. */
export const REFRESH_PATH = "/auth/v1/token?grant_type=refresh_token";

const TOO_MANY = 429;

/** Ce qu'un onglet sait de la session. */
interface Tab {
  readonly deps: KeeperDeps;
  /** La dernière session vue par cet onglet : elle dit si une session existait. */
  session: Session | null;
  /** Le jeton de renouvellement refusé par le serveur, tant qu'aucun autre ne l'a remplacé. */
  lostRefresh: string | null;
  /**
   * Vrai quand l'appareil a refusé d'écrire la session (stockage plein ou bloqué) : celle de
   * la mémoire est alors plus récente que celle du stockage, et c'est elle qui fait foi.
   */
  unsaved: boolean;
  crowded: boolean;
  readonly listeners: Set<() => void>;
}

const tell = (tab: Tab): void => {
  for (const listener of tab.listeners) listener();
};

function setCrowded(tab: Tab, crowded: boolean): void {
  if (tab.crowded === crowded) return;
  tab.crowded = crowded;
  if (crowded) noteGesture("crowdedSeen");
  tell(tab);
}

function setLost(tab: Tab, refresh: string | null): void {
  if (tab.lostRefresh === refresh) return;
  tab.lostRefresh = refresh;
  tell(tab);
}

function otherPlayer({ deps, session }: Tab): Session | null {
  const stored = loadSession(deps.storage, SESSION_KEY);
  return stored !== null && session !== null && isOtherPlayer(stored, session) ? stored : null;
}

/** Relit la session sur l'appareil ; une session neuve rangée par un autre onglet lève la perte. */
function reread(tab: Tab): Session | null {
  const other = otherPlayer(tab);
  if (other !== null) {
    tab.deps.onOtherPlayer?.();
    return other;
  }
  // Une session que l'appareil n'a pas pu ranger ne doit pas être écrasée par l'ancienne :
  // on retente l'écriture, et tant qu'elle échoue, la mémoire fait foi.
  if (tab.unsaved && tab.session !== null && !write(tab, tab.session)) return tab.session;
  const stored = loadSession(tab.deps.storage, SESSION_KEY);
  if (stored === null) return null;
  tab.session = stored;
  setCrowded(tab, false);
  if (stored.refresh !== tab.lostRefresh) setLost(tab, null);
  return stored;
}

function own(tab: Tab): Session | null {
  const stored = reread(tab);
  if (otherPlayer(tab) !== null) throw new SessionLostError();
  return stored;
}

/** Range la session sur l'appareil ; rend faux si l'appareil refuse. */
function write(tab: Tab, session: Session): boolean {
  try {
    tab.deps.storage.setItem(SESSION_KEY, JSON.stringify(session));
    tab.unsaved = false;
  } catch {
    // Stockage plein ou bloqué : le jeu continue avec la session en mémoire, et l'écriture
    // sera retentée à la prochaine lecture (voir `reread`).
    tab.unsaved = true;
  }
  return !tab.unsaved;
}

function save(tab: Tab, next: Session): Session {
  tab.session = next;
  write(tab, next);
  setCrowded(tab, false);
  return next;
}

function giveUp(tab: Tab, refresh: string): never {
  setLost(tab, refresh);
  throw new SessionLostError();
}

/** Toute première visite : un compte anonyme, gardé sur l'appareil. */
async function signUp(tab: Tab): Promise<Session> {
  if (tab.deps.isAway?.() === true) throw new Error("partie dans l'application");
  const created = await tab.deps.post("/auth/v1/signup", {}, null);
  if (created.status === TOO_MANY) {
    setCrowded(tab, true);
    throw new AccountsFullError();
  }
  const next = created.ok ? readSession(await created.json()) : null;
  if (next === null) throw new Error("connexion impossible");
  return save(tab, next);
}

async function refresh(tab: Tab, stale: Session): Promise<Session> {
  const renewed = await tab.deps.post(REFRESH_PATH, { refresh_token: stale.refresh }, null);
  if (renewed.ok) {
    const next = readSession(await renewed.json());
    if (next === null) throw new Error("réponse illisible");
    own(tab);
    return save(tab, next);
  }
  // Panne ou trop d'appels : on réessaiera, avec la même session.
  if (renewed.status !== 400 && renewed.status !== 401) throw new Error("serveur indisponible");
  // Refusé : un autre onglet a peut-être fait tourner ce jeton entre-temps.
  const after = own(tab);
  if (after !== null && after.refresh !== stale.refresh) return after;
  return giveUp(tab, stale.refresh);
}

/**
 * Ouvre la session, à son tour. `known` est celle que l'onglet avait en main avant d'attendre :
 * si l'appareil en a une autre, un autre onglet l'a déjà renouvelée et on la prend telle quelle.
 * Un compte n'est créé que si aucune session n'a jamais existé.
 */
async function open(tab: Tab, known: Session | null): Promise<Session> {
  const stored = own(tab);
  if (stored === null) return known === null ? signUp(tab) : giveUp(tab, known.refresh);
  if (stored.refresh === tab.lostRefresh) return giveUp(tab, stored.refresh);
  if (known === null || stored.refresh !== known.refresh) return stored;
  return refresh(tab, stored);
}

/** La session à utiliser pour un appel ; aucune tant qu'elle est perdue et non remplacée. */
function usable(tab: Tab): Session | null {
  const stored = own(tab);
  if (tab.lostRefresh !== null) throw new SessionLostError();
  return stored;
}

export function withLock<T>(
  locks: SessionLocks | undefined,
  run: () => Promise<T>,
  name = SESSION_LOCK,
): Promise<T> {
  return locks === undefined ? run() : locks.request(name, run);
}

function statusOf(tab: Tab, forget: () => void): SessionStatus {
  return {
    lost: () => tab.lostRefresh !== null,
    crowded: () => tab.crowded,
    subscribe(listener) {
      tab.listeners.add(listener);
      return () => tab.listeners.delete(listener);
    },
    startOver() {
      forget();
    },
  };
}

export function createSessionKeeper(deps: KeeperDeps): SessionKeeper {
  const tab: Tab = {
    deps,
    session: loadSession(deps.storage, SESSION_KEY),
    lostRefresh: null,
    unsaved: false,
    crowded: false,
    listeners: new Set(),
  };
  deps.watch?.((key) => {
    if (key === null || key === SESSION_KEY) reread(tab);
  });

  let opening: Promise<Session> | null = null;
  const renew = (): Promise<Session> => {
    const known = tab.session;
    opening ??= withLock(deps.locks, () => open(tab, known)).finally(() => {
      opening = null;
    });
    return opening;
  };

  const forget = (): Session | null => {
    const left = tab.session;
    if (otherPlayer(tab) === null) deps.storage.setItem(SESSION_KEY, "");
    tab.session = null;
    // Une demande de lien en cours ne concerne plus personne (règle C-09).
    deps.storage.setItem(LINK_KEY, "");
    return left;
  };

  const held = (): Session | null => {
    const stored = reread(tab);
    return stored?.refresh === tab.lostRefresh ? null : stored;
  };

  const take = (next: Session): void => {
    const before = tab.session;
    save(tab, next);
    if (!tab.unsaved) return;
    tab.session = before;
    tab.unsaved = false;
    throw new Error("session non rangée");
  };

  const status = statusOf(tab, forget);
  return { current: () => usable(tab), renew, held, take, forget, status };
}
