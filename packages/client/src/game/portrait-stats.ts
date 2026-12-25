import {
  APEX_LINEAGES,
  FIGURE_IDS,
  HERO_IDS,
  OUTLINE_IDS,
  PIGMENT_IDS,
  WATER_IDS,
  portraitGesture,
} from "@o27/data";
import type { FigureId, Portrait, TextKey, WaterId } from "@o27/data";

interface PortraitTotal {
  readonly gesture: string;
  readonly count: number;
  readonly label: TextKey;
}

export interface PortraitTotals {
  readonly figures: readonly PortraitTotal[];
  readonly waters: readonly PortraitTotal[];
  readonly outlines: readonly PortraitTotal[];
}

function figureLabel(figure: FigureId): TextKey {
  if (figure === "cell") return "portrait.cell";
  const hero = HERO_IDS.find((id) => id === figure);
  if (hero !== undefined) return `hero.${hero}.name`;
  const lineage = APEX_LINEAGES.find((id) => id === figure);
  return lineage === undefined ? "portrait.cell" : `lineage.${lineage}.name`;
}

function waterLabel(water: WaterId): TextKey {
  const pigment = PIGMENT_IDS.find((id) => id === water);
  return pigment === undefined ? "portrait.night" : `pigment.${pigment}`;
}

function totals<Kind extends keyof Portrait>(
  counts: ReadonlyMap<string, number>,
  kind: Kind,
  words: readonly Portrait[Kind][],
  labelOf: (word: Portrait[Kind]) => TextKey,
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
    outlines: totals(counts, "outline", OUTLINE_IDS, (outline) => `portrait.${outline}` as const),
  };
}
