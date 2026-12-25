import { slotOf } from "./places";
import type { Duels, PlayerState } from "./types";
import { seasonDay } from "./unlock";

export function noDuels(): Duels {
  return { day: 0, targets: {}, guarded: {}, week: 0, lost: { sugar: 0, bricks: 0, proteins: 0 } };
}

export function duelsAt(state: PlayerState, when: number): Duels {
  const day = seasonDay(state, when);
  const week = Math.ceil(day / 7);
  const sameDay = state.duels.day === day;
  const sameWeek = state.duels.week === week;
  if (sameDay && sameWeek) return state.duels;
  return {
    day,
    targets: sameDay ? state.duels.targets : {},
    guarded: sameDay ? state.duels.guarded : {},
    week,
    lost: sameWeek ? state.duels.lost : { sugar: 0, bricks: 0, proteins: 0 },
  };
}

type Slots = Readonly<Record<string, number>>;

export function oneMore(slots: Slots, slot: number): Slots {
  return { ...slots, [String(slot)]: (slots[String(slot)] ?? 0) + 1 };
}

export function guardsToday(state: PlayerState, rival: string): number {
  const slot = slotOf(rival);
  return slot === null ? 0 : (state.duels.guarded[String(slot)] ?? 0);
}

export function attacksToday(state: PlayerState, slot: number): number {
  return duelsAt(state, state.now).targets[String(slot)] ?? 0;
}

export function countAttack(state: PlayerState, slot: number): PlayerState {
  const duels = duelsAt(state, state.now);
  return { ...state, duels: { ...duels, targets: oneMore(duels.targets, slot) } };
}
