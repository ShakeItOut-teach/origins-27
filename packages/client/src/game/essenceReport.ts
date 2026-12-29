import type { EssenceGain } from "@o27/core";
import { ESSENCE_SOURCES } from "@o27/data";
import type { EssenceSource } from "@o27/data";
import { line, signed } from "./facts";
import type { Fact } from "./facts";
import { heroName } from "./heroView";
import { gainedCells } from "./revealFacts";
import { fillText, formatCount, pluralForm, translate } from "./text";
import type { Lang } from "./text";

export function essencesFact(lang: Lang, essences: number): Fact {
  const gain = signed(lang, essences);
  return {
    label: fillText(translate(lang, "essence.gained"), { n: gain }),
    parts: [{ icon: line("heroCells"), text: gain }],
  };
}

export interface EssenceLine {
  readonly source: EssenceSource;
  readonly name: string;
  readonly gain: string;
}

export function essenceLines(lang: Lang, { gains }: EssenceGain): readonly EssenceLine[] {
  return ESSENCE_SOURCES.flatMap((source) => {
    const essences = gains[source];
    if (essences === undefined) return [];
    return [
      { source, name: translate(lang, `essence.from.${source}`), gain: signed(lang, essences) },
    ];
  });
}

export function essenceTitle(lang: Lang, { hero }: EssenceGain): string {
  if (hero === null)
    return fillText(translate(lang, "essence.forNone"), {
      organelle: translate(lang, "organelle.symbiosome.name"),
    });
  return fillText(translate(lang, "essence.for"), { name: heroName(lang, hero) });
}

export function essencePaid(lang: Lang, { hero, gains, waiting }: EssenceGain): readonly Fact[] {
  const cells = Object.values(gains).reduce((sum, one) => sum + one, 0) - waiting;
  return hero === null || cells <= 0 ? [] : [gainedCells(lang, { hero, cells })];
}

export function essencesLeft(lang: Lang, { hero, waiting }: EssenceGain): string | null {
  if (hero === null || waiting === 0) return null;
  return fillText(translate(lang, `essence.someWait.${pluralForm(waiting, lang)}`), {
    n: formatCount(waiting, lang),
  });
}
