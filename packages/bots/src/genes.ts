/**
 * Comment un robot choisit ses gènes dans la grille (ADR 0111), toujours de la même façon : il
 * prolonge chaque trait dans sa famille quand il le peut (pour viser une lignée), sinon il prend
 * le premier gène libre de la ligne. Il ne choisit que si la ligne est ouverte et payable.
 */
import { geneRowOffer, geneTraits } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { MutationId, Order } from "@o27/data";

/** L'ordre de gènes qu'un robot enverrait maintenant ; rien s'il ne peut pas choisir. */
export function genesToChoose(state: PlayerState): Order | null {
  const offer = geneRowOffer(state);
  if (offer?.blocked !== null) return null;
  const resource = BALANCE.geneGrid.price.resource;
  if (state.resources[resource] < offer.price[resource]) return null;
  const free = offer.genes.filter((id) => !state.mutations.includes(id));
  const picked: MutationId[] = [];
  for (const trait of geneTraits(state)) {
    const last = trait.at(-1);
    const family = last === undefined ? null : BALANCE.mutations[last].family;
    const same = free.find((id) => BALANCE.mutations[id].family === family && !picked.includes(id));
    if (same !== undefined && picked.length < offer.take) picked.push(same);
  }
  for (const id of free) if (picked.length < offer.take && !picked.includes(id)) picked.push(id);
  return { type: "chooseGenes", genes: picked };
}
