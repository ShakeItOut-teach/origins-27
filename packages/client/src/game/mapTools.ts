import type { PlayerState } from "@o27/core";
import { isVisible } from "./unlock";

export function dropToolCount(state: PlayerState, world: boolean): number {
  return 1 + (world ? 1 : 0) + (isVisible("hunt", state.tier) ? 1 : 0);
}

export function dropDockCount(state: PlayerState): number {
  return (state.sorties.length > 0 ? 1 : 0) + (isVisible("autoHarvest", state.tier) ? 1 : 0);
}
