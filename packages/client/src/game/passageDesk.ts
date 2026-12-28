import { noteGesture } from "./gestures";
import type { PassageDeps } from "./passageCalls";
import { cancelGiving, giveGame, lookAt, resumeGiving } from "./passageGive";
import type { GiveView } from "./passageGive";
import { choose, closeReceiving, newCode, resumeReceiving } from "./passageReceive";
import type { PassageGame, ReceiveView } from "./passageReceive";
import { StorageFullError, readPassage } from "./passageRecord";
import type { PassageKeep } from "./passageRecord";
import { subscriber } from "./subscriber";

export interface EraseView {
  readonly kind: "erase";
  readonly keep: PassageKeep;
  readonly coming: PassageGame;
  readonly here: PassageGame;
}

export type PassageView =
  | Exclude<GiveView | ReceiveView, { readonly kind: "play" }>
  | EraseView
  | { readonly kind: "ask" }
  | { readonly kind: "loading" }
  | { readonly kind: "failed"; readonly closes: boolean; readonly full: boolean };

type Next = PassageView | { readonly kind: "play" };

export type PassageMove = "ask" | "cancel" | "close" | "erase" | "give" | "look" | "retry" | "show";

export interface PassageDesk {
  readonly view: () => PassageView;
  readonly waits: () => PassageMove | null;
  readonly subscribe: (listener: () => void) => () => void;
  readonly find: () => void;
  readonly play: () => void;
  readonly close: () => void;
  readonly pick: (keep: PassageKeep) => void;
  readonly unpick: () => void;
  readonly erase: () => void;
  readonly look: (code: string) => void;
  readonly give: (code: string) => void;
  readonly cancel: () => void;
  readonly bringBack: () => void;
  readonly retry: () => void;
  readonly poll: () => Promise<unknown>;
}

const POLLED: ReadonlySet<PassageView["kind"]> = new Set(["code", "ready"]);
const HELD: ReadonlySet<string | undefined> = new Set(["give", "swap", "gone"]);

interface Room {
  readonly deps: PassageDeps;
  readonly onPlay: () => void;
  readonly listeners: Set<() => void>;
  readonly asked: boolean;
  view: PassageView;
  waits: PassageMove | null;
  turn: number;
  polling: Promise<Next | null> | null;
  task: () => Promise<Next>;
}

function tell(room: Room, more: Partial<Room> = {}): void {
  Object.assign(room, more);
  for (const listener of room.listeners) listener();
}

function show(room: Room, next: Next): void {
  if (next.kind === "play") room.onPlay();
  else tell(room, { waits: null, view: next });
}

function failed({ deps }: Room, error: unknown): PassageView {
  const passage = readPassage(deps.storage);
  const closes = !HELD.has(passage?.step) && !(passage?.step === "wait" && passage.back);
  return { kind: "failed", closes, full: error instanceof StorageFullError };
}

function run(room: Room, waits: PassageMove, task: () => Promise<Next>): void {
  if (room.waits !== null) return;
  room.turn += 1;
  tell(room, { waits, task });
  task().then(
    (next) => {
      show(room, next);
    },
    (error: unknown) => {
      show(room, failed(room, error));
    },
  );
}

function resume({ deps }: Room): Promise<Next> {
  const passage = readPassage(deps.storage);
  if (passage === null) return Promise.resolve({ kind: "play" });
  if (passage.step === "find") return newCode(deps);
  if (passage.step === "type") return Promise.resolve({ kind: "type", code: "", refusal: null });
  return passage.step === "wait" || passage.step === "swap" || passage.step === "erase"
    ? resumeReceiving(deps)
    : resumeGiving(deps);
}

async function leave({ deps, asked, polling }: Room): Promise<Next> {
  const last = await polling;
  if (last?.kind === "done" || last?.kind === "refused") return last;
  const stepNow = () => readPassage(deps.storage)?.step;
  if (stepNow() === "give" || stepNow() === "gone") return resumeGiving(deps);
  const arrived = await closeReceiving(deps);
  if (arrived !== null) return arrived;
  if (stepNow() === "gone") return { kind: "gone" };
  return { kind: asked ? "ask" : "play" };
}

async function pollOnce(room: Room): Promise<Next | null> {
  const { turn, view, deps } = room;
  try {
    const next = await (view.kind === "ready" ? resumeGiving : resumeReceiving)(deps);
    if (room.turn === turn) show(room, next);
    return next;
  } catch (error) {
    if (room.turn === turn && error instanceof StorageFullError)
      tell(room, { view: failed(room, error), task: () => resume(room) });
    return null;
  }
}

function poll(room: Room): Promise<Next | null> {
  if (room.waits !== null || !POLLED.has(room.view.kind)) return Promise.resolve(room.view);
  room.polling ??= pollOnce(room).finally(() => {
    room.polling = null;
  });
  return room.polling;
}

export function createPassageDesk(
  deps: PassageDeps,
  start: "ask" | "resume",
  onPlay: () => void,
): PassageDesk {
  const asked = start === "ask";
  const room: Room = {
    ...{ deps, onPlay, asked, listeners: new Set(), waits: null, turn: 0, polling: null },
    view: { kind: asked ? "ask" : "loading" },
    task: () => resume(room),
  };
  if (asked) noteGesture("passageAsked");
  else run(room, "show", room.task);
  const ask = (): void => {
    run(room, "ask", () => newCode(deps));
  };
  return {
    view: () => room.view,
    waits: () => room.waits,
    subscribe: subscriber(room.listeners),
    find: ask,
    bringBack: ask,
    play: onPlay,
    close() {
      run(room, "close", () => leave(room));
    },
    pick(keep) {
      const { view } = room;
      if (view.kind === "choice")
        run(room, "show", () => Promise.resolve({ ...view, kind: "erase", keep }));
    },
    unpick() {
      const { view } = room;
      if (view.kind === "erase")
        run(room, "show", () => Promise.resolve({ ...view, kind: "choice" }));
    },
    erase() {
      const { view } = room;
      if (view.kind === "erase") run(room, "erase", () => choose(deps, view.keep));
    },
    look(code) {
      run(room, "look", () => lookAt(deps, code));
    },
    give(code) {
      const { view } = room;
      if (view.kind === "confirm") run(room, "give", () => giveGame(deps, code, view.by));
    },
    cancel() {
      run(room, "cancel", () => cancelGiving(deps));
    },
    retry() {
      run(room, "retry", room.task);
    },
    poll: () => poll(room),
  };
}
