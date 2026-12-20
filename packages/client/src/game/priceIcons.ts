/**
 * Les icônes d'une ligne de prix (`CostLine`) pour les légendes du « ? » (G-60) : chaque ressource
 * montrée, puis le chronomètre de la durée, seulement là où l'écran montre ce prix.
 */
import { rankResearchOffer, researchOffer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import type { EvolutionId, ResourceId } from "@o27/data";
import { line } from "./facts";
import type { FactIcon } from "./facts";
import { evolutionBlockReason } from "./researchTree";
import type { Lang } from "./text";

/** Dans l'ordre de `CostLine` : toutes les ressources (ou celles à payer), puis la durée. */
export function costLineIcons(
  cost: Readonly<Record<ResourceId, number>>,
  withTime: boolean,
  paidOnly = false,
): FactIcon[] {
  const shown = paidOnly ? RESOURCE_IDS.filter((id) => cost[id] > 0) : RESOURCE_IDS;
  return [...shown.map((id) => line(id)), ...(withTime ? [line("time")] : [])];
}

/** Le prix d'une évolution, quand sa fiche le montre (rien ne la bloque). */
export function evolutionPriceIcons(state: PlayerState, lang: Lang, id: EvolutionId): FactIcon[] {
  if (evolutionBlockReason(state, lang, id) !== null) return [];
  return costLineIcons(researchOffer(state, id).cost, true);
}

/** Le prix du rang suivant des cellules filles, quand la page le propose. */
export function rankPriceIcons(state: PlayerState): FactIcon[] {
  if (state.rankResearch !== null) return [];
  const offer = rankResearchOffer(state);
  return offer.blocked === "maxLevel" ? [] : costLineIcons(offer.cost, true);
}
