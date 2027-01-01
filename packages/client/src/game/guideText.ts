import { enGuidePage, enGuideTerms, frGuidePage, frGuideTerms } from "@o27/data/guide";
import type { GuideTextKey } from "@o27/data/guide";
import type { GuideHole } from "./guideSteps";
import { heroName } from "./heroView";
import { fillText, formatCount, formatDuration, isScience, pickText, translate } from "./text";
import type { Lang, WordSets } from "./text";
import { tutorialText } from "./tutorial";

const TEXTS: WordSets<GuideTextKey> = {
  fr: { simple: frGuidePage, terms: frGuideTerms },
  en: { simple: enGuidePage, terms: enGuideTerms },
};

function holeText(lang: Lang, hole: GuideHole): string {
  if (typeof hole === "number") return formatCount(hole, lang);
  if (typeof hole === "string") return hole;
  return "ms" in hole ? formatDuration(hole.ms, lang) : heroName(lang, hole.hero);
}

export function guideText(
  lang: Lang,
  key: GuideTextKey,
  fill: Readonly<Record<string, GuideHole>> = {},
): string {
  const pick = (one: GuideTextKey): string => pickText(TEXTS, lang, one, isScience());
  const holes = Object.entries(fill).map(([name, hole]) => [name, holeText(lang, hole)] as const);
  const text = pick(key).replace(/\{w:(\w+)\}/g, (_, word: string) =>
    pick(`guide.word.${word}` as GuideTextKey),
  );
  return tutorialText(fillText(text, Object.fromEntries(holes)), (one) => translate(lang, one));
}

export interface GuidePart {
  readonly text: string;
  readonly strong: boolean;
  readonly sign: string | null;
}

const MARKED = /\[([^|\]]+)\|([^\]]+)\]|\*([^*]+)\*/g;

export function guideParts(text: string): GuidePart[] {
  const parts: GuidePart[] = [];
  const plain = (piece: string): void => {
    if (piece !== "") parts.push({ text: piece, strong: false, sign: null });
  };
  let from = 0;
  for (const found of text.matchAll(MARKED)) {
    plain(text.slice(from, found.index));
    parts.push({ text: found[1] ?? found[3] ?? "", strong: true, sign: found[2] ?? null });
    from = found.index + found[0].length;
  }
  plain(text.slice(from));
  return parts;
}
