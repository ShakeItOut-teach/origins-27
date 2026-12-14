import { levelCost } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";

/** Le joueur a-t-il de quoi payer ce niveau de ce bâtiment, tout de suite ? */
export function canAfford(state: PlayerState, organelle: OrganelleId, toLevel: number): boolean {
  const cost = levelCost(state, organelle, toLevel);
  return RESOURCE_IDS.every((id) => state.resources[id] >= cost[id]);
}
