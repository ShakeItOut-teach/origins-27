import { noteGesture } from "./gestures";
import {
  PREVIOUS_KEY,
  REFRESH_PATH,
  SESSION_KEY,
  isRecord,
  isSamePlayer,
  loadSession,
  readSession,
  withLock,
} from "./session";
import type { Post, Session, SessionLocks, SessionStorage, StorageWatch } from "./session";
import { readJson, writeJson, writeText } from "./shelf";
import { subscriber } from "./subscriber";

export const KEPT_KEY = "o27.parties-gardees.v1";

export interface KeptGame {
  readonly session: Session;
  readonly since: number;
  readonly told: boolean;
}

export type Reopening = "opened" | "gone" | "failed" | "full" | "left";

export interface KeptGames {
  readonly list: () => readonly KeptGame[];
  readonly subscribe: (listener: () => void) => () => void;
  readonly keep: (session: Session) => boolean;
  readonly seen: () => void;
  readonly drop: (game: KeptGame) => void;
  readonly reopen: (game: KeptGame, isWanted?: () => boolean) => Promise<Reopening>;
}

export interface KeptDeps {
  readonly storage: SessionStorage;
  readonly post: Post;
  readonly now: () => number;
  readonly held: () => Session | null;
  readonly locks?: SessionLocks | undefined;
  readonly watch?: StorageWatch | undefined;
}

function readKept(value: unknown): KeptGame | null {
  const session = isRecord(value) ? readSession(value.session) : null;
  if (session === null || !isRecord(value)) return null;
  const since = typeof value.since === "number" ? value.since : 0;
  return { session, since, told: value.told === true };
}

function load(storage: SessionStorage): readonly KeptGame[] {
  const stored = readJson(storage, KEPT_KEY);
  if (!Array.isArray(stored)) return [];
  const current = loadSession(storage, SESSION_KEY);
  return stored
    .map(readKept)
    .filter((one) => one !== null)
    .filter(({ session }) => current === null || !isSamePlayer(session, current));
}

const without = (games: readonly KeptGame[], session: Session): readonly KeptGame[] =>
  games.filter((one) => !isSamePlayer(one.session, session));

async function swap(
  { storage, post, now, held }: KeptDeps,
  wanted: KeptGame,
  isWanted: () => boolean,
): Promise<Reopening> {
  const isIt = (one: KeptGame): boolean => isSamePlayer(one.session, wanted.session);
  const game = load(storage).find(isIt);
  if (game === undefined) return "gone";
  const reply = await post(REFRESH_PATH, { refresh_token: game.session.refresh }, null);
  if (reply.status === 400 || reply.status === 401) return "gone";
  const session = reply.ok ? readSession(await reply.json()) : null;
  if (session === null) return "failed";
  const games = load(storage);
  if (!isWanted()) {
    const told = games.map((one) => (isIt(one) ? { ...one, session, told: true } : one));
    writeJson(storage, KEPT_KEY, told);
    return "left";
  }
  const rest = games.filter((one) => !isIt(one));
  const left = held();
  const next = left === null ? rest : [...rest, { session: left, since: now(), told: true }];
  const safe =
    writeJson(storage, KEPT_KEY, [...next, { ...game, session }]) &&
    writeText(storage, SESSION_KEY, JSON.stringify(session));
  if (!safe) return "full";
  writeJson(storage, KEPT_KEY, next);
  return "opened";
}

export function openKeptHere(storage: SessionStorage): boolean {
  const waiting = loadSession(storage, PREVIOUS_KEY);
  const game = load(storage).at(-1)?.session ?? waiting;
  if (game === null || !writeText(storage, SESSION_KEY, JSON.stringify(game))) return false;
  if (game === waiting) writeText(storage, PREVIOUS_KEY, "");
  else writeJson(storage, KEPT_KEY, load(storage));
  return true;
}

export function createKeptGames(deps: KeptDeps): KeptGames {
  const { storage } = deps;
  const listeners = new Set<() => void>();
  const tell = (): void => {
    for (const listener of listeners) listener();
  };
  let closed = false;
  let read = { from: "", games: [] as readonly KeptGame[] };
  deps.watch?.((key) => {
    if (key === null || key === KEPT_KEY || key === SESSION_KEY) tell();
  });
  return {
    list() {
      const games = load(storage).map((one) => (closed ? { ...one, told: true } : one));
      const from = JSON.stringify(games);
      if (from !== read.from) read = { from, games };
      return read.games;
    },
    subscribe: subscriber(listeners),
    keep(session) {
      closed = false;
      const game = { session, since: deps.now(), told: false };
      const kept = writeJson(storage, KEPT_KEY, [...without(load(storage), session), game]);
      tell();
      return kept;
    },
    seen() {
      if (load(storage).every(({ told }) => told)) return;
      closed = !writeJson(
        storage,
        KEPT_KEY,
        load(storage).map((one) => ({ ...one, told: true })),
      );
      tell();
    },
    drop(game) {
      writeJson(storage, KEPT_KEY, without(load(storage), game.session));
      tell();
    },
    async reopen(game, isWanted = () => true) {
      const outcome = await withLock(deps.locks, () => swap(deps, game, isWanted)).catch(
        (): Reopening => "failed",
      );
      if (outcome === "opened") noteGesture("keptGameOpened");
      tell();
      return outcome;
    },
  };
}
