import { payableStars, starsInOrder } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { isVisible } from "./unlock";

export function starsReady(state: PlayerState): number {
  return isVisible("heroGrowth", state.tier) ? payableStars(state.heroes) : 0;
}

export function purseShown(state: PlayerState): boolean {
  if (!isVisible("heroGrowth", state.tier)) return false;
  return state.heroes.amber > 0 || starsInOrder(state.heroes).length > 0;
}
