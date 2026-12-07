/**
 * Les pigments de la cellule (ADR 0075) : le joueur choisit la teinte de sa cellule dès sa
 * naissance, parmi six pigments d'aquarelle, et la change quand il veut, gratuitement. Les
 * teintes travaillées ou de saison (Noël…) viendront plus tard, à côté, et seront payantes.
 */

/** Les six pigments, dans l'ordre du nuancier, du rouge au violet. */
export const PIGMENT_IDS = [
  "madder",
  "ochre",
  "sapGreen",
  "verdigris",
  "cobalt",
  "violet",
] as const;
export type PigmentId = (typeof PIGMENT_IDS)[number];

/** La teinte de chaque pigment, de 0 à 359 : la même que celle d'une cellule tirée au hasard. */
export const PIGMENT_HUES: Readonly<Record<PigmentId, number>> = {
  madder: 340,
  ochre: 35,
  sapGreen: 85,
  verdigris: 165,
  cobalt: 220,
  violet: 280,
};

/**
 * Les mesures du nuancier, sans rien de personnel (règle C-17) : à la naissance, le pigment
 * proposé gardé ou un autre choisi ; plus tard, un pigment changé ; et chaque pigment pris.
 */
export const PIGMENT_GESTURES = [
  "pigKept",
  "pigBorn",
  "pigChanged",
  "pigMadder",
  "pigOchre",
  "pigSapGreen",
  "pigVerdigris",
  "pigCobalt",
  "pigViolet",
] as const;
