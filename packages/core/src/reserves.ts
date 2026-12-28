/**
 * Ce que les compteurs montrent d'une réserve (ADR 0085, plan R-56) : pleine ou non, ce qu'elle
 * gagne vraiment par milliseconde, et le temps avant la prochaine énergie. Le moteur le calcule ;
 * l'écran l'affiche.
 */
import { BALANCE } from "@o27/data";
import type { ResourceId, TroopId } from "@o27/data";
import { crisisRate } from "./crisis";
import { inFirstHour } from "./energy";
import { upkeepRate } from "./hunt";
import { spliceEnding } from "./splice-lots";
import { capacity, productionRate } from "./stats";
import type { PlayerState } from "./types";

const HOUR_MS = 3_600_000;

/** La réserve est-elle pleine ? */
export function isFull(state: PlayerState, resource: ResourceId): boolean {
  return state.resources[resource] >= capacity(state, resource);
}

/** Ce que la réserve gagne vraiment : sa production pendant une crise, moins ce que mangent les troupes. */
export function netRate(state: PlayerState, resource: ResourceId): number {
  const made = crisisRate(state, productionRate(state, resource));
  return made - (resource === "sugar" ? upkeepRate(state) : 0);
}

function nextPointIn(state: PlayerState): number {
  return state.energyAt + BALANCE.energy.regenSeconds * 1000 - state.now;
}

export function nextEnergyIn(state: PlayerState): number | null {
  return inFirstHour(state) ? null : nextPointIn(state);
}

export function energyIn(state: PlayerState, need: number): number {
  return nextPointIn(state) + (need - state.energy - 1) * BALANCE.energy.regenSeconds * 1000;
}

export interface BirthUpkeep {
  readonly perHour: number;
  readonly outruns: boolean;
}

export function birthUpkeep(state: PlayerState, troop: TroopId | null, count: number): BirthUpkeep {
  const coming = spliceEnding(state.troops, state);
  if (state.training !== null) coming[state.training.troop] += state.training.remaining;
  for (const lot of state.trainingQueue) coming[lot.troop] += lot.count;
  if (troop !== null) coming[troop] += Math.max(0, count);
  const after = upkeepRate({ ...state, troops: coming, splicing: null });
  const made = crisisRate(state, productionRate(state, "sugar"));
  return { perHour: after * HOUR_MS, outruns: after > made };
}
