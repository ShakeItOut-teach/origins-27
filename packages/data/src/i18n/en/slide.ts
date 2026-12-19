import type { frSlide } from "../fr/slide";

/** Textes anglais : la lame de la cellule. Mêmes clés que `fr/slide.ts`, vérifiées par le compilateur. */
export const enSlide = {
  "slide.label": "Your cell’s slide",
  "slide.organelle": "{o}, level {n}",
  "slide.organelleNew": "{o}, to build",
} as const satisfies Record<keyof typeof frSlide, string>;
