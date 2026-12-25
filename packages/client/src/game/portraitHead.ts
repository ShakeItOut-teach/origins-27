import type { FigureId } from "@o27/data";

export type HeadFigure = Exclude<FigureId, "cell">;

export function portraitHead(figure: HeadFigure, big: boolean): string {
  return `/portrait/${big ? "" : "petit/"}${figure}.webp`;
}
