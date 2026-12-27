import { noteGesture } from "./gestures";
import { REFRESH_PATH, SESSION_KEY, isRecord, loadSession, readSession, withLock } from "./session";
import type { Post, Session, SessionLocks, SessionStorage, StorageWatch } from "./session";
import { readJson, writeJson, writeText } from "./shelf";
import { subscriber } from "./subscriber";

export const KEPT_KEY = "o27.parties-gardees.v1";

export interface KeptGame {
  readonly session: Session;
  readonly since: number;
  readonly told: boolean;
}

export type Reopening = "opened" | "gone" | "failed";

export interface KeptGames {
  readonly list: () => readonly KeptGame[];
  readonly subscribe: (listener: () => void) => () => void;
  readonly keep: (session: Session) => boolean;
  readonly seen: () => void;
  readonly drop: (game: KeptGame) => void;
  readonly reopen: (game: KeptGame) => Promise<Reopening>;
}

export interface KeptDeps {
  readonly storage: SessionStorage;
  readonly post: Post;
  readonly now: () => number;
  readonly locks?: SessionLocks | undefined;
  readonly watch?: StorageWatch | undefined;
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

export function isSamePlayer(one: Session, other: Session): boolean {
  const player = playerOf(one);
  return player === null || playerOf(other) === null
    ? one.refresh === other.refresh
    : player === playerOf(other);
}

function readText(text: string | null): Session | null {
  return loadSession({ getItem: () => text }, SESSION_KEY);
}

export function changesPlayer(before: string | null, after: string | null): boolean {
  const from = readText(before);
  const to = readText(after);
  if (from === null || to === null) return false;
  return playerOf(from) !== null && playerOf(to) !== null && !isSamePlayer(from, to);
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

async function swap({ storage, post, now }: KeptDeps, wanted: KeptGame): Promise<Reopening> {
  const games = load(storage);
  const game = games.find(({ session }) => isSamePlayer(session, wanted.session));
  if (game === undefined) return "gone";
  const rest = without(games, game.session);
  const reply = await post(REFRESH_PATH, { refresh_token: game.session.refresh }, null);
  if (reply.status === 400 || reply.status === 401) return "gone";
  const session = reply.ok ? readSession(await reply.json()) : null;
  if (session === null) return "failed";
  const left = loadSession(storage, SESSION_KEY);
  const next = left === null ? rest : [...rest, { session: left, since: now(), told: true }];
  const safe =
    writeJson(storage, KEPT_KEY, [...next, { ...game, session }]) &&
    writeText(storage, SESSION_KEY, JSON.stringify(session));
  if (!safe) return "failed";
  writeJson(storage, KEPT_KEY, next);
  return "opened";
}

export function createKeptGames(deps: KeptDeps): KeptGames {
  const { storage } = deps;
  const listeners = new Set<() => void>();
  const tell = (): void => {
    for (const listener of listeners) listener();
  };
  let read = { from: "", games: [] as readonly KeptGame[] };
  deps.watch?.((key) => {
    if (key === null || key === KEPT_KEY || key === SESSION_KEY) tell();
  });
  return {
    list() {
      const games = load(storage);
      const from = JSON.stringify(games);
      if (from !== read.from) read = { from, games };
      return read.games;
    },
    subscribe: subscriber(listeners),
    keep(session) {
      const game = { session, since: deps.now(), told: false };
      const kept = writeJson(storage, KEPT_KEY, [...without(load(storage), session), game]);
      tell();
      return kept;
    },
    seen() {
      if (load(storage).every(({ told }) => told)) return;
      noteGesture("keptGameSeen");
      writeJson(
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
    async reopen(game) {
      const outcome = await withLock(deps.locks, () => swap(deps, game)).catch(
        (): Reopening => "failed",
      );
      if (outcome === "opened") noteGesture("keptGameOpened");
      tell();
      return outcome;
    },
  };
}
