import { questReady, questsRenewAt } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { noteGesture } from "./gestures";
import { deviceShelf, readJson, writeJson } from "./shelf";
import type { Shelf } from "./shelf";
import { isVisible } from "./unlock";

export const QUEST_TRIP_KEY = "o27.quete-coffre.v1";

export const TOLD_AT = 3;

export interface TripMemory {
  readonly on: boolean;
  readonly opened: number;
  readonly told: boolean;
  readonly day: number;
  readonly led: readonly string[];
}

export type QuestDay = Pick<PlayerState, "quests" | "heroes" | "seasonStart" | "seed" | "tier">;

const count = (value: unknown): number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : 0;

const isText = (value: unknown): value is string => typeof value === "string";

function recalled(kept: unknown): TripMemory {
  const from: Partial<Record<keyof TripMemory, unknown>> =
    typeof kept === "object" && kept !== null ? kept : {};
  return {
    on: from.on !== false,
    opened: count(from.opened),
    told: from.told === true,
    day: count(from.day),
    led: Array.isArray(from.led) ? from.led.filter(isText) : [],
  };
}

const nameOf = ({ seed }: QuestDay, rank: number): string => `${String(seed)}/${String(rank)}`;

const ledToday = (state: QuestDay, memory: TripMemory): readonly string[] =>
  memory.day === questsRenewAt(state) ? memory.led : [];

export function dueQuests(state: QuestDay, memory: TripMemory): readonly number[] {
  const opens = isVisible("dailyQuests", state.tier) && isVisible("heroes", state.tier);
  if (!memory.on || !opens || state.quests === null || state.heroes.arrival > 0) return [];
  const led = ledToday(state, memory);
  return state.quests.items.flatMap((quest, index) =>
    questReady(quest) && !led.includes(nameOf(state, index)) ? [index] : [],
  );
}

export interface QuestTrip {
  readonly get: () => TripMemory;
  readonly subscribe: (listener: () => void) => () => void;
  readonly turn: (on: boolean) => void;
  readonly seen: (state: QuestDay) => void;
  readonly lead: (state: QuestDay) => void;
  readonly arrived: () => number | null;
  readonly leave: () => void;
  readonly took: () => void;
  readonly tells: () => boolean;
  readonly told: () => void;
}

export function createQuestTrip(shelf: Shelf | null): QuestTrip {
  const listeners = new Set<() => void>();
  let memory = recalled(readJson(shelf, QUEST_TRIP_KEY));
  let visiting = false;
  let landing: number | null = null;
  let isKept = true;
  const hold = (next: TripMemory): void => {
    memory = next;
    for (const listener of listeners) listener();
  };
  const reread = (): void => {
    const found = isKept ? readJson(shelf, QUEST_TRIP_KEY) : null;
    if (found === null) return;
    const next = recalled(found);
    if (JSON.stringify(next) !== JSON.stringify(memory)) hold(next);
  };
  const keep = (change: Partial<TripMemory>): void => {
    const next = { ...memory, ...change };
    isKept = writeJson(shelf, QUEST_TRIP_KEY, next);
    hold(next);
  };
  const seen = (state: QuestDay): void => {
    reread();
    const due = dueQuests(state, memory).map((rank) => nameOf(state, rank));
    if (due.length === 0) return;
    keep({ day: questsRenewAt(state), led: [...ledToday(state, memory), ...due] });
  };
  return {
    get: () => memory,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    turn(on) {
      reread();
      if (on === memory.on) return;
      noteGesture(on ? "questTripOn" : "questTripOff");
      keep({ on });
    },
    seen,
    lead(state) {
      noteGesture("questTrip");
      visiting = true;
      landing = dueQuests(state, memory)[0] ?? null;
      seen(state);
    },
    arrived() {
      const first = landing;
      landing = null;
      return first;
    },
    leave() {
      visiting = false;
      landing = null;
    },
    took() {
      if (!visiting) return;
      noteGesture("questTripOpen");
      reread();
      keep({ opened: memory.opened + 1 });
    },
    tells: () => visiting && memory.on && !memory.told && memory.opened >= TOLD_AT,
    told() {
      reread();
      if (memory.told) return;
      noteGesture("questTripTold");
      keep({ told: true });
    },
  };
}

let shared: QuestTrip | null = null;

export function questTrip(): QuestTrip {
  shared ??= createQuestTrip(deviceShelf());
  return shared;
}
