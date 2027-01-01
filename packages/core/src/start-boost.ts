import { BALANCE, elementTier } from "@o27/data";
import type { BoostTarget } from "@o27/data";
import type { PlayerState } from "./types";
import { orderTier } from "./unlock";

export const START_MS = BALANCE.boost.startMinutes * 60_000;

type Purse = Pick<PlayerState, "boostMs" | "startBoostMs">;

export function allBoostsOpen(tier: number): boolean {
  return tier >= BALANCE.boost.tier;
}

export function boostOpen(tier: number, target: BoostTarget): boolean {
  if (target === "training") return tier >= orderTier("trainTroop") && tier < elementTier("map");
  return tier >= (target === "construction" ? orderTier("useBoost") : BALANCE.boost.tier);
}

export function usableBoostMs(state: Purse & Pick<PlayerState, "tier">): number {
  return allBoostsOpen(state.tier) ? state.boostMs : state.startBoostMs;
}

export function startPurse(gainedMs: number): number {
  return Math.min(START_MS, gainedMs);
}

export function bornPurse(): Purse {
  return { boostMs: START_MS, startBoostMs: START_MS };
}

export function withFirstChests(state: Purse, gainedMs: number): Purse {
  if (state.boostMs === 0) return { boostMs: gainedMs, startBoostMs: startPurse(gainedMs) };
  return {
    boostMs: state.boostMs + Math.max(0, gainedMs - START_MS),
    startBoostMs: state.startBoostMs,
  };
}

export function spentPurse(state: Purse, spentMs: number): Purse {
  return {
    boostMs: state.boostMs - spentMs,
    startBoostMs: Math.max(0, state.startBoostMs - spentMs),
  };
}
