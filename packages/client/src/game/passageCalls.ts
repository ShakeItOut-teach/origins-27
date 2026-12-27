import { forgetArrival } from "./arrival";
import type { PassageCrypto } from "./passageCrypto";
import {
  REFRESH_PATH,
  SESSION_KEY,
  createSessionKeeper,
  isRecord,
  readSession,
  withLock,
} from "./session";
import type { Post, Session, SessionLocks, SessionStorage } from "./session";
import { SAVE_KEY } from "./store";

export type PassageStorage = SessionStorage & Pick<Storage, "removeItem">;

export interface PassageDeps {
  readonly storage: PassageStorage;
  readonly post: Post;
  readonly now: () => number;
  readonly crypto: PassageCrypto;
  readonly locks?: SessionLocks | undefined;
}

export type Said = Readonly<Record<string, unknown>> & { readonly status: string };

const PASSAGE_LOCK = "o27.passage";
const TOO_MANY = 429;
const GAME = "/functions/v1/jeu/";

export const oneTab = <T>(deps: PassageDeps, run: () => Promise<T>): Promise<T> =>
  withLock(deps.locks, run, PASSAGE_LOCK);

export async function openSession(deps: PassageDeps): Promise<Session> {
  const keeper = createSessionKeeper(deps);
  return keeper.current() ?? keeper.renew();
}

export async function freshSession(deps: PassageDeps): Promise<Session> {
  const keeper = createSessionKeeper(deps);
  keeper.current();
  return keeper.renew();
}

export async function asPlayer(deps: PassageDeps, path: string, body: unknown): Promise<Response> {
  const first = await deps.post(GAME + path, body, (await openSession(deps)).access);
  if (first.status !== 401) return first;
  return deps.post(GAME + path, body, (await freshSession(deps)).access);
}

export const withAccess = (
  { post }: PassageDeps,
  path: string,
  body: unknown,
  { access }: Session,
): Promise<Response> => post(GAME + path, body, access);

export async function saidIn(reply: Response): Promise<Said> {
  if (reply.status === TOO_MANY) return { status: "tooMany" };
  if (!reply.ok) throw new Error(`passage : ${String(reply.status)}`);
  const said: unknown = await reply.json();
  if (!isRecord(said) || typeof said.status !== "string") throw new Error("réponse illisible");
  return { ...said, status: said.status };
}

export const ask = async (deps: PassageDeps, path: string, body: unknown): Promise<Said> =>
  saidIn(await asPlayer(deps, path, body));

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

export function changeSession({ storage }: PassageDeps, session: Session): void {
  storage.setItem(SESSION_KEY, JSON.stringify(session));
  storage.removeItem(SAVE_KEY);
  forgetArrival(storage);
}
