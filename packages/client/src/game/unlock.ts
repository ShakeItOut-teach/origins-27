/** Ce que le joueur a le droit de voir, d'après la table de déblocage. */
import { BALANCE, RETIRED_ORGANELLES, TUTORIAL_REWARD_COUNTERS, UNLOCKS } from "@o27/data";
import type { OrderType, OrganelleId, ResourceId, UiElementId } from "@o27/data";

const ELEMENT_TIER = new Map<UiElementId, number>(
  UNLOCKS.flatMap((unlock) => unlock.ui.map((element) => [element, unlock.tier] as const)),
);

/** Vrai si l'élément existe pour un joueur de ce palier. Sinon il ne doit pas être affiché du tout. */
export function isVisible(element: UiElementId, tier: number): boolean {
  return (ELEMENT_TIER.get(element) ?? Number.POSITIVE_INFINITY) <= tier;
}

/** Le palier où l'élément s'ouvre ; une erreur s'il n'est dans aucune ligne de la table. */
export function elementTier(element: UiElementId): number {
  const tier = ELEMENT_TIER.get(element);
  if (tier === undefined) throw new RangeError(`élément hors de la table : ${element}`);
  return tier;
}

const ORDER_TIER = new Map<OrderType, number>(
  UNLOCKS.flatMap((unlock) => unlock.orders.map((order) => [order, unlock.tier] as const)),
);

/** Vrai si l'ordre est permis à ce palier : avant, ce qu'il sert n'existe pas à l'écran. */
export function isOrderOpen(order: OrderType, tier: number): boolean {
  return (ORDER_TIER.get(order) ?? Number.POSITIVE_INFINITY) <= tier;
}

/** Vrai si la ressource se montre à ce palier : à partir de celui où son compteur s'ouvre. */
export function isResourceShown(id: ResourceId, tier: number): boolean {
  return isVisible(TUTORIAL_REWARD_COUNTERS[id], tier);
}

/** Vrai si l'organite existe à ce palier : à partir de celui où sa case s'ouvre dans la cellule. */
export function isOrganelleOpen(id: OrganelleId, tier: number): boolean {
  // Un organite retiré (ADR 0135) n'apparaît plus, même déjà bâti.
  return BALANCE.organelles[id].tier <= tier && !RETIRED_ORGANELLES.includes(id);
}

/** Tous les éléments visibles à un palier donné. */
export function visibleElements(tier: number): UiElementId[] {
  return UNLOCKS.filter((unlock) => unlock.tier <= tier).flatMap((unlock) => unlock.ui);
}

/** Vrai si ce qui s'ouvre au palier `at` (une question, un chapitre de tutos) est ouvert à ce palier. */
export function isTierOpen(at: number, tier: number): boolean {
  return at <= tier;
}
