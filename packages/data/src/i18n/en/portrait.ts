import type { frPortrait } from "../fr/portrait";

export const enPortrait = {
  "portrait.part.figure": "Figure",
  "portrait.part.water": "Water",
  "portrait.part.outline": "Outline",
  "portrait.own": "Your cell",
  "portrait.parts": "Your portrait",
  "portrait.locked": "{name}, not yours yet",
  "portrait.gap.hero": "To be found in a hero chest.",
  "portrait.gap.title": "Set foot on dry land: it will be yours next season, with its ferns.",
  "portrait.gap.ferns": "Set foot on dry land: they will be yours next season.",
  "portrait.gap.repelled": "Repel {n} attacks.",
  "portrait.path.hero": "Go to the chests",
  "portrait.path.repelled": "Go to the defence",
  "portrait.lost": "This choice was not kept. Touch it again.",
  "portrait.cell": "Their cell",
  "portrait.night": "Night",
  "portrait.membrane": "Membrane",
  "portrait.cilia": "Cilia",
  "portrait.cuirass": "Cuirass",
  "portrait.ferns": "Ferns",
} as const satisfies Record<keyof typeof frPortrait, string>;
