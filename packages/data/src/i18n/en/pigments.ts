/** English texts: the cell's pigment (ADR 0075). */
import type { frPigments } from "../fr/pigments";

export const enPigments = {
  "pigment.label": "Your colour",
  "pigment.change": "Change it whenever you like, for free.",
  "pigment.madder": "Madder",
  "pigment.ochre": "Ochre",
  "pigment.sapGreen": "Sap green",
  "pigment.verdigris": "Verdigris",
  "pigment.cobalt": "Cobalt",
  "pigment.violet": "Mars violet",
} as const satisfies Record<keyof typeof frPigments, string>;
