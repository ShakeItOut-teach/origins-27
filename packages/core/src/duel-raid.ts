import { awaitsDuel } from "./escort";
import type { Loot } from "./loot";
import { sortiesOf, updateSortie } from "./sorties";
import type { PlayerState, Raid } from "./types";

export function awaitedRaid(
  state: PlayerState,
  slot: number,
  resolveAt: number | undefined,
): Raid | undefined {
  return sortiesOf(state, "raid").find(
    (raid) =>
      raid.versus === slot &&
      awaitsDuel(raid) &&
      (resolveAt === undefined || raid.resolveAt === resolveAt),
  );
}

export function foughtRaid(
  state: PlayerState,
  raid: Raid,
  outcome: NonNullable<Raid["outcome"]>,
  taken: Loot,
  points: number,
): PlayerState {
  const { sugar, bricks, proteins } = taken;
  const returnsAt = Math.max(raid.returnsAt, state.now);
  return {
    ...updateSortie(state, { ...raid, sugar, bricks, proteins, returnsAt, outcome }),
    counters: { ...state.counters, duelPoints: state.counters.duelPoints + points },
  };
}

export function amongFriends(
  attacker: PlayerState,
  slot: number,
  resolveAt: number | undefined,
): PlayerState {
  const raid = awaitedRaid(attacker, slot, resolveAt);
  return raid === undefined ? attacker : updateSortie(attacker, { ...raid, friend: true });
}
