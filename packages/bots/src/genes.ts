/**
 * Comment un robot choisit ses gènes dans la grille (ADR 0112), toujours de la même façon. Il suit
 * un plan, une paire par ligne : les gènes d'économie pour la plupart des joueurs ; le grand
 * pilleur prend la Division rapide et les Harpons à la deuxième ligne (journal d'équilibrage,
 * 15/12/2026). Une paire déjà entamée (une ancienne partie) se complète par les premiers gènes
 * libres. Il ne choisit que si la ligne est ouverte et payable.
 */
import { geneRowOffer, genesPrice } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { MutationId, Order } from "@o27/data";

/** Une paire de gènes par ligne de la grille, dans l'ordre des traits. */
export type GenePlan = readonly (readonly MutationId[])[];

/** Le plan des joueurs qui récoltent et bâtissent : les gènes d'économie. */
export const ECONOMY_PLAN: GenePlan = [
  ["fastMetabolism", "digestivePouch"],
  ["thrift", "quickDivision"],
  ["voracity", "swarming"],
];

/** Le plan du grand pilleur : la Division rapide et les Harpons à la deuxième ligne. */
export const RAIDER_PLAN: GenePlan = [
  ["fastMetabolism", "digestivePouch"],
  ["quickDivision", "harpoon"],
  ["voracity", "swarming"],
];

/** Le grand pilleur : six attaques par jour ou plus (journal d'équilibrage, 15/12/2026). */
export const RAIDER_RAIDS_PER_DAY = 6;

/** Le plan d'un robot, selon le nombre d'attaques qu'il lance par jour. */
export function planFor(raidsPerDay: number): GenePlan {
  return raidsPerDay >= RAIDER_RAIDS_PER_DAY ? RAIDER_PLAN : ECONOMY_PLAN;
}

/** L'ordre de gènes qu'un robot enverrait maintenant ; rien s'il ne peut pas choisir. */
export function genesToChoose(state: PlayerState, plan: GenePlan = ECONOMY_PLAN): Order | null {
  const offer = geneRowOffer(state);
  if (offer?.blocked !== null) return null;
  const resource = BALANCE.geneGrid.price.resource;
  if (state.resources[resource] < genesPrice(offer, offer.take)) return null;
  const free = offer.genes.filter((id) => !state.mutations.includes(id));
  const wanted = (plan[offer.row - 1] ?? []).filter((id) => free.includes(id));
  const picked = [...wanted, ...free.filter((id) => !wanted.includes(id))].slice(0, offer.take);
  return { type: "chooseGenes", genes: picked };
}
