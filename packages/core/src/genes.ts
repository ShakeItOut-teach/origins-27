/**
 * Les gènes : chaque mutation appartient à une famille, une colonne de la grille (ADR 0111).
 * Trois gènes d'une famille ouvrent sa lignée, qui apporte un avantage durable ; les familles
 * désignent aussi la lignée de l'APEX. Les cellules filles ne demandent plus de gènes.
 */
import { BALANCE } from "@o27/data";
import type { GeneFamily, StatId, TroopId } from "@o27/data";
import type { PlayerState } from "./types";
import { pathAllows } from "./paths";
import { rankAcquired } from "./troop-ranks";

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

/**
 * Le joueur peut-il faire naître cette sorte de cellule fille ? Son palier, sa branche pour une
 * troupe des 27 chemins, et son rang, acquis par la recherche au Réticulum (lot 3). Les gènes
 * ne comptent plus : ils désignent l'APEX (ADR 0111).
 */
export function troopUnlocked(state: PlayerState, troop: TroopId): boolean {
  return (
    state.tier >= BALANCE.troops[troop].tier &&
    rankAcquired(state, troop) &&
    pathAllows(state, troop)
  );
}
