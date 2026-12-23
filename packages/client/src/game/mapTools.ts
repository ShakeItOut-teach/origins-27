import type { PlayerState } from "@o27/core";
import { isOrderOpen, isVisible } from "./unlock";

export function toolCount(state: PlayerState, world: boolean): number {
  const table = isVisible("hunt", state.tier) ? 1 : 0;
  if (!world) return 1 + table;
  return 2 + table + (isOrderOpen("migrate", state.tier) ? 1 : 0);
}

export function dockCount(state: PlayerState, world: boolean): number {
  const auto = isVisible("autoHarvest", state.tier) ? 1 : 0;
  return auto + (world ? 2 : state.sorties.length > 0 ? 1 : 0);
}
