/**
 * L'image d'une lignée d'APEX, la même partout où l'animal se montre : sa fiche, le Muséum,
 * l'écran de fermeture. Ce sont des gravures faites avec Gemini, fond retiré, couleurs passées,
 * choisies par le propriétaire à la place des peintures de l'ADR 0059 (ADR 0065).
 */
import type { ApexLineage } from "@o27/data";

export function apexFigureSrc(lineage: ApexLineage): string {
  return `/apex/${lineage}.webp`;
}

/**
 * L'APEX de l'arrivée, en deux tailles : la copie de 640 px (faite par
 * `scripts/make-small-gravures.cjs`) suffit au téléphone, la figure entière au grand écran.
 */
export const ARRIVAL_APEX = {
  src: apexFigureSrc("tyrannosaur"),
  srcSet: `/apex/640/tyrannosaur.webp 640w, ${apexFigureSrc("tyrannosaur")} 1200w`,
  sizes: "(min-width: 768px) 440px, min(80vw, 320px)",
} as const;
