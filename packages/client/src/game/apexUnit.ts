/**
 * L'APEX en unité de combat (ADR 0116) : sa gravure (`public/apex/<lignée>.webp`, ADR 0065),
 * recadrée sur l'animal et réduite à la taille d'une cellule fille, tête à droite comme elles.
 * Choix du propriétaire du 15/12/2026 : « Proposition C ». Ce n'est pas une silhouette gravée :
 * c'est l'écart à G-01 et G-04 que l'ADR 0116 consigne.
 */
import { APEX_LINEAGES } from "@o27/data";
import type { ApexLineage } from "@o27/data";
import type { Loco } from "./troopKit";

/** Les gravures font toutes 1200 × 760 points (charte § 7). */
export const FIGURE_WIDTH = 1200;
export const FIGURE_HEIGHT = 760;
/** L'animal occupe 44 points sur 48, comme une silhouette de cellule fille. */
const FILL = 44 / 48;

/**
 * Où est l'animal dans sa gravure : x, y, largeur, hauteur, en points de la figure (là où
 * l'image n'est pas transparente), et sa façon d'avancer, qui suit la posture de sa planche :
 * le prédateur marche gueule en avant, le cuirassé rampe, le volant plane, le géant marche.
 */
export const APEX_UNIT = {
  tyrannosaur: { crop: [60, 105, 1080, 555], loco: "marche" },
  dromaeosaur: { crop: [60, 68, 1080, 624], loco: "bonds" },
  brachiosaur: { crop: [209, 38, 782, 684], loco: "marche" },
  triceratops: { crop: [60, 81, 1080, 598], loco: "rampe" },
  ankylosaur: { crop: [60, 100, 1080, 560], loco: "rampe" },
  stegosaur: { crop: [60, 95, 1080, 570], loco: "rampe" },
  parasaurolophus: { crop: [138, 38, 924, 684], loco: "marche" },
  pterosaur: { crop: [60, 82, 1080, 596], loco: "bonds" },
  earlyBird: { crop: [60, 52, 1080, 656], loco: "bonds" },
} as const satisfies Record<
  ApexLineage,
  { readonly crop: readonly [number, number, number, number]; readonly loco: Loco }
>;

/** La place de la gravure entière dans la case carrée de l'icône, en pour cent de la case. */
export interface UnitFrame {
  readonly left: number;
  readonly top: number;
  readonly width: number;
}

const r2 = (n: number): number => Math.round(n * 100) / 100;

/** Recadrer : l'animal centré dans sa case, son plus grand côté sur 44 points de 48. */
export function unitFrame(lineage: ApexLineage): UnitFrame {
  const [x, y, w, h] = APEX_UNIT[lineage].crop;
  const scale = FILL / Math.max(w, h);
  return {
    left: r2(((1 - w * scale) / 2 - x * scale) * 100),
    top: r2(((1 - h * scale) / 2 - y * scale) * 100),
    width: r2(FIGURE_WIDTH * scale * 100),
  };
}

/** Le décalage de chaque lignée dans son mouvement : deux APEX voisins ne bougent pas ensemble. */
export function unitDelay(lineage: ApexLineage): number {
  const index = APEX_LINEAGES.indexOf(lineage);
  return -Math.round(((index * 0.37) % 1.6) * 100) / 100;
}
