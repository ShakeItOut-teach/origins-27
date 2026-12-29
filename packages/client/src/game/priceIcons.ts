/**
 * Les icônes d'une ligne de prix (`CostLine`) pour les légendes du « ? » (G-60) : chaque ressource
 * montrée, puis le chronomètre de la durée, seulement là où l'écran montre ce prix.
 */
import { boostChoices, rankResearchOffer, researchOffer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import type { EvolutionId, ResourceId } from "@o27/data";
import { line } from "./facts";
import type { FactIcon } from "./facts";
import { evolutionBlockReason } from "./researchTree";
import type { Lang } from "./text";

/**
 * Les ressources qu'une ligne de prix montre, dans l'ordre : toutes, ou seulement celles à payer
 * (`paidOnly`, une greffe de gène). Le seul endroit où ce choix s'écrit, pour la ligne et sa légende.
 */
export function shownResources(
  cost: Readonly<Record<ResourceId, number>>,
  paidOnly = false,
): readonly ResourceId[] {
  return paidOnly ? RESOURCE_IDS.filter((id) => cost[id] > 0) : RESOURCE_IDS;
}

/** Dans l'ordre de `CostLine` : les ressources montrées, puis la durée. */
export function costLineIcons(
  cost: Readonly<Record<ResourceId, number>>,
  withTime: boolean,
): FactIcon[] {
  return [...shownResources(cost).map((id) => line(id)), ...(withTime ? [line("time")] : [])];
}

/** Le prix d'une évolution, quand sa fiche le montre (rien ne la bloque). */
export function evolutionPriceIcons(state: PlayerState, lang: Lang, id: EvolutionId): FactIcon[] {
  if (evolutionBlockReason(state, lang, id) !== null) return [];
  return costLineIcons(researchOffer(state, id).cost, true);
}

export function rankIcons(state: PlayerState): FactIcon[] {
  if (state.rankResearch !== null)
    return boostChoices(state, "rankResearch").length > 0 ? [line("boost")] : [];
  const offer = rankResearchOffer(state);
  return offer.blocked === "maxLevel" ? [] : costLineIcons(offer.cost, true);
}
