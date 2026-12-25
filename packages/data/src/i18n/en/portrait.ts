import type { frPortrait } from "../fr/portrait";

export const enPortrait = {
  "portrait.cell": "Their cell",
  "portrait.night": "Night",
  "portrait.membrane": "Membrane",
  "portrait.cilia": "Cilia",
  "portrait.cuirass": "Cuirass",
  "portrait.ferns": "Ferns",
  "stats.portrait.figures": "Profile pictures: figure chosen (30 days)",
  "stats.portrait.waters": "Profile pictures: water chosen (30 days)",
  "stats.portrait.outlines": "Profile pictures: outline chosen (30 days)",
} as const satisfies Record<keyof typeof frPortrait, string>;
