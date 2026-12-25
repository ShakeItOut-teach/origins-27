import { FIGURE_IDS, OUTLINE_IDS, WATER_IDS, isHeroFigure, portraitGesture } from "@o27/data";
import type { FigureId, OutlineId, Portrait, TextKey, WaterId } from "@o27/data";
import type { GuardKey } from "./guardText";

interface PortraitTotal {
  readonly gesture: string;
  readonly count: number;
  readonly label: GuardKey;
}

export interface PortraitTotals {
  readonly figures: readonly PortraitTotal[];
  readonly waters: readonly PortraitTotal[];
  readonly outlines: readonly PortraitTotal[];
}

export function figureLabel(figure: FigureId): TextKey {
  if (figure === "cell") return "portrait.cell";
  return isHeroFigure(figure) ? `hero.${figure}.name` : `lineage.${figure}.name`;
}

export function waterLabel(water: WaterId): TextKey {
  return water === "night" ? "portrait.night" : `pigment.${water}`;
}

export function outlineLabel(outline: OutlineId): TextKey {
  return `portrait.${outline}`;
}

function totals<Kind extends keyof Portrait>(
  counts: ReadonlyMap<string, number>,
  kind: Kind,
  words: readonly Portrait[Kind][],
  labelOf: (word: Portrait[Kind]) => GuardKey,
): PortraitTotal[] {
  return words
    .flatMap((word) => {
      const gesture = portraitGesture(kind, word);
      const count = counts.get(gesture) ?? 0;
      return count > 0 ? [{ gesture, count, label: labelOf(word) }] : [];
    })
    .sort((one, other) => other.count - one.count);
}

export function portraitTotals(counts: ReadonlyMap<string, number>): PortraitTotals {
  return {
    figures: totals(counts, "figure", FIGURE_IDS, figureLabel),
    waters: totals(counts, "water", WATER_IDS, waterLabel),
    outlines: totals(counts, "outline", OUTLINE_IDS, outlineLabel),
  };
}
