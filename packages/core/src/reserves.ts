/**
 * Ce que les compteurs montrent d'une réserve (ADR 0085, plan R-56) : pleine ou non, ce qu'elle
 * gagne vraiment par milliseconde, et le temps avant la prochaine énergie. Le moteur le calcule ;
 * l'écran l'affiche.
 */
import { BALANCE } from "@o27/data";
import type { ResourceId, TroopId } from "@o27/data";
import { crisisRate } from "./crisis";
import { troopUpkeepPerHour, upkeepRate } from "./hunt";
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

/** Ce qu'ajoutent des naissances, vu avant de les lancer (ADR 0103). */
export interface BirthUpkeep {
  /** L'entretien ajouté, en millionièmes de sucre par heure, réductions comprises. */
  readonly addedPerHour: number;
  /** Vrai si, toutes nées, la production de sucre ne suffirait plus à les nourrir. */
  readonly outruns: boolean;
}

/**
 * Ce que coûtent à nourrir `count` naissances de plus de la sorte `troop`. La production est
 * comparée à l'entretien de toutes les cellules filles attendues : celles qui vivent, le lot en
 * cours, la file, puis ces naissances-ci. La crise de saison compte, comme dans `netRate`.
 */
export function birthUpkeep(state: PlayerState, troop: TroopId, count: number): BirthUpkeep {
  const coming: Record<TroopId, number> = { ...state.troops };
  if (state.training !== null) coming[state.training.troop] += state.training.remaining;
  for (const lot of state.trainingQueue) coming[lot.troop] += lot.count;
  coming[troop] += Math.max(0, count);
  const after = upkeepRate({ ...state, troops: coming });
  const made = crisisRate(state, productionRate(state, "sugar"));
  // Par heure, comme la fiche de la cellule fille la lit : exact, sans l'arrondi à la milliseconde.
  const addedPerHour = Math.max(0, count) * troopUpkeepPerHour(state, troop);
  return { addedPerHour, outruns: after > made };
}
