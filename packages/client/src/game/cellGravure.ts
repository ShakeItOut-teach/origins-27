/**
 * La gravure de la cellule au centre de la lame (ADR 0140) : faite par le propriétaire, réduite à
 * 400 points en WebP dans `public/cellules/`. Elle n'est jamais dans le paquet du premier
 * chargement : le navigateur la demande à part (règle F-15). Le jeu ne nomme pas de stade : la
 * gravure suit la zone, comme dans le prototype v3 qu'il a validé (`refonte-ux\v3\app.js`,
 * `FORME`). Aucune règle de jeu ici : rien ne dépend de la gravure.
 */
import { describeCreature } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { PigmentId } from "@o27/data";
import { nearestPigment } from "./pigment";

/** Les quatre gravures de la cellule, de la plus simple à la plus grande. */
export const CELL_STAGES = ["bacterium", "eukaryote", "colony", "multicellular"] as const;
export type CellStage = (typeof CELL_STAGES)[number];

/**
 * La gravure de chaque zone, des Abysses à la terre ferme : bactérie dans les Abysses et la zone
 * de minuit, eucaryote dans la zone crépusculaire, colonie dans la zone éclairée, pluricellulaire
 * sur la terre ferme.
 */
const ZONE_STAGES: readonly CellStage[] = [
  "bacterium",
  "bacterium",
  "eukaryote",
  "colony",
  "multicellular",
];

/** La gravure de la cellule dans cette zone ; hors de la carte, la plus proche. */
export function cellStage(zone: number): CellStage {
  const index = Math.min(ZONE_STAGES.length - 1, Math.max(0, Math.floor(zone)));
  return ZONE_STAGES[index] ?? "bacterium";
}

export function cellGravureUrl(stage: CellStage): string {
  return `/cellules/cellule-${stage}.webp`;
}

/**
 * Le lavis posé sur la gravure : le pigment du joueur, ou, s'il n'en a pas pris, celui qui est le
 * plus proche de la teinte que sa cellule a déjà (la même règle que la page de naissance).
 */
export function cellPigment(state: PlayerState): PigmentId {
  return state.pigment ?? nearestPigment(describeCreature(state).hue);
}
