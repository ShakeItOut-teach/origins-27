import { MICRO, applyOrder, createPlayer, partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order, TroopId } from "@o27/data";

const T0 = 1_800_000_000_000;

export function splicer(
  troops: Partial<Record<TroopId, number>> = { hunter: 40 },
  change: Partial<PlayerState> = {},
): PlayerState {
  const base = createPlayer(7, T0, T0 + 9 * 86_400_000, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    ...{ tier: 8, troopRank: 3, troops: partyOf(troops) },
    organelles: { ...base.organelles, nucleus: 5, nursery: 3, vacuole: 5, spliceosome: 2 },
    resources: { sugar: 100_000 * MICRO, bricks: 100_000 * MICRO, proteins: 100_000 * MICRO },
    ...change,
  };
}

export function ordered(state: PlayerState, orders: readonly Order[]): PlayerState {
  return orders.reduce((now, order) => {
    const result = applyOrder(now, order, now.now);
    if (!result.ok) throw new Error(result.error);
    return result.state;
  }, state);
}

export const escorting = (hunter: number): Partial<PlayerState> => ({
  escort: {
    ...{ attack: "1", slot: 9, startedAt: 0, arrivesAt: 1, returnsAt: null, held: false },
    ...{ party: partyOf({ hunter }), losses: partyOf({}) },
  },
});

export const transform = (troop: TroopId, into: TroopId, count: number): Order => ({
  type: "transformTroop",
  troop,
  into,
  count,
});
