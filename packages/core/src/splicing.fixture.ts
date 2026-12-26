import { MICRO, advance, applyOrder, createPlayer, partyOf } from "./index";
import type { OrderResult, PlayerState } from "./index";
import type { Order, TroopId } from "@o27/data";

const DAY_MS = 86_400_000;
export const SEASON = 1_800_000_000_000;
export const START = SEASON + 9 * DAY_MS + 3_600_000;

export function splicer(
  troops: Partial<Record<TroopId, number>> = { hunter: 100 },
  change: Partial<PlayerState> = {},
): PlayerState {
  const base = createPlayer(7, SEASON, START, { worldSeed: 27, slot: 4 });
  const ready: PlayerState = {
    ...base,
    tier: 8,
    troopRank: 3,
    counters: { ...base.counters, harvests: 10, organellesBuilt: 4, mutationsChosen: 1 },
    organelles: {
      ...base.organelles,
      nucleus: 5,
      mitochondrion: 5,
      ribosome: 3,
      vacuole: 5,
      nursery: 1,
      reticulum: 4,
      spliceosome: 1,
    },
    resources: { sugar: 90_000 * MICRO, bricks: 60_000 * MICRO, proteins: 9_000 * MICRO },
    troops: partyOf(troops),
    shieldUntil: SEASON + 27 * DAY_MS,
    ...change,
  };
  return advance(ready, START).state;
}

export function played(result: OrderResult): PlayerState {
  if (!result.ok) throw new Error(`refusé : ${result.error}`);
  return result.state;
}

export function splice(
  state: PlayerState,
  troop: TroopId,
  into: TroopId,
  count: number,
): PlayerState {
  return played(applyOrder(state, { type: "transformTroop", troop, into, count }, state.now));
}

export function refusal(state: PlayerState, order: Order): string | null {
  const result = applyOrder(state, order, state.now);
  return result.ok ? null : result.error;
}

export const CANCEL = { type: "undoStart", target: "splicing" } as const;
