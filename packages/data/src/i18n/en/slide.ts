import type { frSlide } from "../fr/slide";

/** Textes anglais : la lame de la cellule. Mêmes clés que `fr/slide.ts`, vérifiées par le compilateur. */
export const enSlide = {
  "slide.label": "Your cell’s slide",
  "slide.organelle": "{o}, level {n}",
  "slide.organelleNew": "{o}, to build",
  "slide.arrange": "Arrange",
  "slide.done": "Finish arranging",
  "slide.hint": "Touch an organelle, or drag it, to move it or change its wash.",
  "slide.picked": "{o}: touch a free place.",
  "slide.freeSpot": "Free place",
  "slide.color": "Change the wash",
  "slide.colorOf": "The wash of {o}",
  "slide.colorOriginal": "Original",
  "slide.stain": "Change the ground",
  "slide.stainTitle": "The ground of the slide",
  "slide.stain.plain": "No stain",
  "slide.stain.gram": "Gram violet",
  "slide.stain.methylene": "Methylene blue",
  "slide.stain.eosin": "Eosin",
  "slide.reset": "Put back in order",
  "gesture.slideArrange": "Slide: Arrange opened",
  "gesture.slideMove": "Slide: organelle moved",
  "gesture.slideWash": "Slide: wash changed",
  "gesture.slideStain": "Slide: ground changed",
} as const satisfies Record<keyof typeof frSlide, string>;
