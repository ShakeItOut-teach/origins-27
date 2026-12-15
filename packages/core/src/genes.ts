/**
 * Les gènes : chaque mutation appartient à une famille, une colonne de la grille (ADR 0112).
 * Trois gènes d'une famille ouvrent sa lignée, qui apporte un avantage durable ; les familles
 * désignent aussi la lignée de l'APEX. Les cellules filles ne demandent plus de gènes.
 */
import { BALANCE } from "@o27/data";
import type { GeneFamily, StatId } from "@o27/data";
import type { PlayerState } from "./types";

/** Nombre de gènes que le joueur possède dans une famille. */
export function familyGenes(state: PlayerState, family: GeneFamily): number {
  let count = 0;
  for (const id of state.mutations) if (BALANCE.mutations[id].family === family) count += 1;
  return count;
}

/** La lignée d'une famille est-elle ouverte ? Les lignées n'existent pas avant leur palier. */
export function hasLineage(state: PlayerState, family: GeneFamily): boolean {
  return (
    state.tier >= BALANCE.genes.tier && familyGenes(state, family) >= BALANCE.genes.lineageGenes
  );
}

/** Ce que les lignées ouvertes ajoutent à une statistique, en pourcentage. */
export function lineagePercent(state: PlayerState, stat: StatId): number {
  if (state.tier < BALANCE.genes.tier) return 0;
  let total = 0;
  for (const family of Object.keys(BALANCE.lineages) as GeneFamily[]) {
    const lineage = BALANCE.lineages[family];
    if (lineage.stat === stat && hasLineage(state, family)) total += lineage.percent;
  }
  return total;
}
