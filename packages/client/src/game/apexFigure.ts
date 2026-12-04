/**
 * L'image d'une lignée d'APEX, la même partout où l'animal se montre : sa fiche, le Muséum,
 * l'écran de fermeture. Ce sont des illustrations peintes, fond retiré, choisies par le
 * propriétaire à la place des gravures (ADR 0059).
 */
import type { ApexLineage } from "@o27/data";

export function apexFigureSrc(lineage: ApexLineage): string {
  return `/apex/${lineage}.webp`;
}
