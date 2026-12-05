/**
 * L'image d'une lignée d'APEX, la même partout où l'animal se montre : sa fiche, le Muséum,
 * l'écran de fermeture. Ce sont des gravures faites avec Gemini, fond retiré, couleurs passées,
 * choisies par le propriétaire à la place des peintures de l'ADR 0059 (ADR 0065).
 */
import type { ApexLineage } from "@o27/data";

export function apexFigureSrc(lineage: ApexLineage): string {
  return `/apex/${lineage}.webp`;
}
