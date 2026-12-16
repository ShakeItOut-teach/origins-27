/**
 * L'APEX en unité de combat (ADR 0116) : sa gravure (`public/apex/<lignée>.webp`, ADR 0065),
 * recadrée sur l'animal et réduite à la taille d'une cellule fille, tête à droite comme elles,
 * dans une vignette légère faite à l'avance (`public/apex/icon/`).
 * Choix du propriétaire du 15/12/2026 : « Proposition C ». Ce n'est pas une silhouette gravée :
 * c'est l'écart à G-01 et G-04 que l'ADR 0116 consigne.
 */
import { APEX_LINEAGES } from "@o27/data";
import type { ApexLineage } from "@o27/data";
import type { Loco } from "./troopKit";

/**
 * Sa façon d'avancer, qui suit la posture de sa planche : le prédateur marche gueule en avant,
 * le cuirassé rampe, le volant plane, le géant marche.
 */
export const APEX_UNIT = {
  tyrannosaur: { loco: "marche" },
  dromaeosaur: { loco: "bonds" },
  brachiosaur: { loco: "marche" },
  triceratops: { loco: "rampe" },
  ankylosaur: { loco: "rampe" },
  stegosaur: { loco: "rampe" },
  parasaurolophus: { loco: "marche" },
  pterosaur: { loco: "bonds" },
  earlyBird: { loco: "bonds" },
} as const satisfies Record<ApexLineage, { readonly loco: Loco }>;

/** Le côté de la vignette, en pixels : deux fois la plus grande icône (32 px), nette partout. */
export const UNIT_ICON_SIDE = 64;

/**
 * La vignette de l'APEX en unité : sa gravure déjà recadrée sur l'animal (son plus grand côté
 * sur 44 points de 48, centré), retournée tête à droite, en 64 px et environ 2 Ko. Fabriquée
 * depuis la grande gravure par `scripts/make-apex-icons.cjs` : une liste de 24 px ne charge plus
 * des planches de 1 200 px (50 à 126 Ko chacune).
 */
export function apexUnitSrc(lineage: ApexLineage): string {
  return `/apex/icon/${lineage}.webp`;
}

/** Le décalage de chaque lignée dans son mouvement : deux APEX voisins ne bougent pas ensemble. */
export function unitDelay(lineage: ApexLineage): number {
  const index = APEX_LINEAGES.indexOf(lineage);
  return -Math.round(((index * 0.37) % 1.6) * 100) / 100;
}
