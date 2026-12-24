import type { PlayerState } from "@o27/core";
import { isOrderOpen, isVisible } from "./unlock";

export type TopTool = "rise" | "legend";
export type DockTool = "marches" | "you" | "auto";

export function topTools(state: PlayerState, world: boolean): readonly TopTool[] {
  return world && isOrderOpen("migrate", state.tier) ? ["rise", "legend"] : ["legend"];
}

export function dockTools(state: PlayerState, world: boolean): readonly DockTool[] {
  const tools: DockTool[] = world || state.sorties.length > 0 ? ["marches"] : [];
  if (world) tools.push("you");
  if (isVisible("autoHarvest", state.tier)) tools.push("auto");
  return tools;
}
