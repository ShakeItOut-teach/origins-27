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
  "gesture.pigKept": "Suggested colour kept at birth",
  "gesture.pigBorn": "Another colour chosen at birth",
  "gesture.pigChanged": "Colour changed after birth",
  "gesture.pigMadder": "Madder chosen",
  "gesture.pigOchre": "Ochre chosen",
  "gesture.pigSapGreen": "Sap green chosen",
  "gesture.pigVerdigris": "Verdigris chosen",
  "gesture.pigCobalt": "Cobalt chosen",
  "gesture.pigViolet": "Mars violet chosen",
} as const satisfies Record<keyof typeof frPigments, string>;
