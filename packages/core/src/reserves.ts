/**
 * Ce que les compteurs montrent d'une réserve (ADR 0085, plan R-56) : pleine ou non, ce qu'elle
 * gagne vraiment par milliseconde, et le temps avant la prochaine énergie. Le moteur le calcule ;
 * l'écran l'affiche.
 */
import { BALANCE } from "@o27/data";
import type { ResourceId } from "@o27/data";
import { crisisRate } from "./crisis";
import { upkeepRate } from "./hunt";
import { capacity, productionRate } from "./stats";
import type { PlayerState } from "./types";

/** La réserve est-elle pleine ? */
export function isFull(state: PlayerState, resource: ResourceId): boolean {
  return state.resources[resource] >= capacity(state, resource);
}

/** Ce que la réserve gagne vraiment : sa production pendant une crise, moins ce que mangent les troupes. */
export function netRate(state: PlayerState, resource: ResourceId): number {
  const made = crisisRate(state, productionRate(state, resource));
  return made - (resource === "sugar" ? upkeepRate(state) : 0);
}

/** Le temps, en millisecondes, avant la prochaine énergie. */
export function nextEnergyIn(state: PlayerState): number {
  return state.energyAt + BALANCE.energy.regenSeconds * 1000 - state.now;
}
