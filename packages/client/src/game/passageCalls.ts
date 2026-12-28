import { forgetArrival } from "./arrival";
import { dropKept, keepAside } from "./keptGames";
import type { PassageCrypto } from "./passageCrypto";
import { StorageFullError, dropPassage, savePassage } from "./passageRecord";
import type { Passage } from "./passageRecord";
import {
  REFRESH_PATH,
  SESSION_KEY,
  createSessionKeeper,
  isRecord,
  isSamePlayer,
  loadSession,
  readSession,
  withLock,
} from "./session";
import type { Post, Session, SessionLocks, SessionStorage } from "./session";
import { writeText } from "./shelf";
import { SAVE_KEY } from "./store";

export type PassageStorage = SessionStorage & Pick<Storage, "removeItem">;

export interface PassageDeps {
  readonly storage: PassageStorage;
  readonly post: Post;
  readonly now: () => number;
  readonly crypto: PassageCrypto;
  readonly locks?: SessionLocks | undefined;
  readonly silence?: (access: string) => Promise<void>;
}

export type Said = Readonly<Record<string, unknown>> & { readonly status: string };

const PASSAGE_LOCK = "o27.passage";
const TOO_MANY = 429;
const GAME = "/functions/v1/jeu/";

export const oneTab = <T>(deps: PassageDeps, run: () => Promise<T>): Promise<T> =>
  withLock(deps.locks, run, PASSAGE_LOCK);

export function keepStep({ storage }: PassageDeps, passage: Passage): void {
  try {
    savePassage(storage, passage);
  } catch {
    storage.removeItem(SAVE_KEY);
    savePassage(storage, passage);
  }
}

export const markGone = (deps: PassageDeps): Promise<boolean> =>
  withLock(deps.locks, () => {
    const isAway = loadSession(deps.storage, SESSION_KEY) === null;
    if (isAway) savePassage(deps.storage, { step: "gone" });
    else dropPassage(deps.storage);
    return Promise.resolve(isAway);
  });

function mustWrite({ storage }: PassageDeps, write: () => boolean): void {
  if (write()) return;
  storage.removeItem(SAVE_KEY);
  if (!write()) throw new StorageFullError();
}

const setAside = (deps: PassageDeps, session: Session): void => {
  mustWrite(deps, () => keepAside(deps.storage, session, deps.now()));
};

export async function openSession(deps: PassageDeps): Promise<Session> {
  const keeper = createSessionKeeper(deps);
  const session = keeper.current() ?? (await keeper.renew());
  if (loadSession(deps.storage, SESSION_KEY) === null) throw new StorageFullError();
  return session;
}

export async function freshSession(deps: PassageDeps): Promise<Session> {
  const keeper = createSessionKeeper(deps);
  keeper.current();
  return keeper.renew();
}

type Guested = Extract<Passage, { readonly guest: Session | null }>;

const NOWHERE: SessionStorage = { getItem: () => null, setItem: () => undefined };

const guestSession = ({ post }: PassageDeps): Promise<Session> =>
  createSessionKeeper({ post, storage: NOWHERE }).renew();

export interface Heard {
  readonly reply: Response;
  readonly by: Session;
}

export async function asPlayer(deps: PassageDeps, path: string, body: unknown): Promise<Heard> {
  const by = await openSession(deps);
  const reply = await deps.post(GAME + path, body, by.access);
  if (reply.status !== 401) return { reply, by };
  const renewed = await freshSession(deps);
  return { reply: await deps.post(GAME + path, body, renewed.access), by: renewed };
}

export const withAccess = (
  { post }: PassageDeps,
  path: string,
  body: unknown,
  { access }: Session,
): Promise<Response> => post(GAME + path, body, access);

export async function askAsGuest(
  deps: PassageDeps,
  passage: Guested,
  body: unknown,
): Promise<Heard> {
  if (passage.guest !== null) {
    const reply = await withAccess(deps, "passage", body, passage.guest);
    if (reply.status !== 401) return { reply, by: passage.guest };
  }
  const guest = await guestSession(deps);
  keepStep(deps, { ...passage, guest });
  return { reply: await withAccess(deps, "passage", body, guest), by: guest };
}

export async function saidIn(reply: Response): Promise<Said> {
  if (reply.status === TOO_MANY) return { status: "tooMany" };
  if (!reply.ok) throw new Error(`passage : ${String(reply.status)}`);
  const said: unknown = await reply.json();
  if (!isRecord(said) || typeof said.status !== "string") throw new Error("réponse illisible");
  return { ...said, status: said.status };
}

export async function ask(deps: PassageDeps, path: string, body: unknown) {
  const { reply, by } = await asPlayer(deps, path, body);
  return { said: await saidIn(reply), by };
}

export const numberIn = (said: Said, name: string): number => {
  const value = said[name];
  if (typeof value !== "number") throw new Error("réponse illisible");
  return value;
};

export async function renewed(deps: PassageDeps, old: Session): Promise<Session | null> {
  const reply = await deps.post(REFRESH_PATH, { refresh_token: old.refresh }, null);
  if (reply.status === 400 || reply.status === 401) return null;
  const session = reply.ok ? readSession(await reply.json()) : null;
  if (session === null) throw new Error("session indisponible");
  return session;
}

export const putAside = (deps: PassageDeps, session: Session): Promise<void> =>
  withLock(deps.locks, () => {
    setAside(deps, session);
    return Promise.resolve();
  });

export const putSession = (
  deps: PassageDeps,
  session: Session,
  known: readonly Session[],
): Promise<void> =>
  withLock(deps.locks, () => {
    const { storage } = deps;
    const current = loadSession(storage, SESSION_KEY);
    if (current !== null && isSamePlayer(current, session)) return Promise.resolve();
    const isKnown = current === null || known.some((one) => isSamePlayer(one, current));
    if (!isKnown) setAside(deps, current);
    mustWrite(deps, () => writeText(storage, SESSION_KEY, JSON.stringify(session)));
    dropKept(storage, session);
    if (current === null) return Promise.resolve();
    storage.removeItem(SAVE_KEY);
    forgetArrival(storage);
    return Promise.resolve();
  });
