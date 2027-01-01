import { enGuidePage, frGuidePage } from "@o27/data/guide";
import type { GuideTextKey } from "@o27/data/guide";
import type { GuideHole } from "./guideSteps";
import { heroName } from "./heroView";
import { fillText, formatDuration, isScience, pickText, translate } from "./text";
import type { Lang, WordSets } from "./text";
import { tutorialText } from "./tutorial";

const TEXTS: WordSets<GuideTextKey> = {
  fr: { simple: frGuidePage, terms: {} },
  en: { simple: enGuidePage, terms: {} },
};

function holeText(lang: Lang, hole: GuideHole): string | number {
  if (typeof hole !== "object") return hole;
  if ("troop" in hole) return translate(lang, `troop.${hole.troop}.name`);
  return "ms" in hole ? formatDuration(hole.ms, lang) : heroName(lang, hole.hero);
}

export function guideText(
  lang: Lang,
  key: GuideTextKey,
  fill: Readonly<Record<string, GuideHole>> = {},
): string {
  const holes = Object.entries(fill).map(([name, hole]) => [name, holeText(lang, hole)] as const);
  const text = pickText(TEXTS, lang, key, isScience());
  return tutorialText(fillText(text, Object.fromEntries(holes)), (one) => translate(lang, one));
}

export interface GuidePart {
  readonly text: string;
  readonly strong: boolean;
}

export const guideParts = (text: string): GuidePart[] =>
  text
    .split("*")
    .map((part, index) => ({ text: part, strong: index % 2 === 1 }))
    .filter((part) => part.text !== "");
