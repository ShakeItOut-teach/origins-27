import type { Duels, PlayerState } from "./types";
import { seasonDay } from "./unlock";

export function noDuels(): Duels {
  return { day: 0, targets: {}, week: 0, lost: { sugar: 0, bricks: 0, proteins: 0 } };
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
    week,
    lost: sameWeek ? state.duels.lost : { sugar: 0, bricks: 0, proteins: 0 },
  };
}

export function attacksToday(state: PlayerState, slot: number): number {
  return duelsAt(state, state.now).targets[String(slot)] ?? 0;
}

export function countAttack(state: PlayerState, slot: number): PlayerState {
  const duels = duelsAt(state, state.now);
  const key = String(slot);
  return {
    ...state,
    duels: { ...duels, targets: { ...duels.targets, [key]: (duels.targets[key] ?? 0) + 1 } },
  };
}
