import { HEROES } from "@o27/data";
import type { HeroId, TextKey } from "@o27/data";
import { line, percent, signed } from "./facts";
import type { Fact } from "./facts";
import { heroName } from "./heroView";
import { fillText, formatCount, translate } from "./text";
import type { Lang } from "./text";

const t = (lang: Lang, key: TextKey): string => translate(lang, key);

export function amberMissingFact(lang: Lang, missing: number, level: number): Fact {
  return {
    label: fillText(t(lang, "hero.amberMissing"), { n: formatCount(missing, lang), level }),
    parts: [
      { icon: line("amber"), text: signed(lang, -missing) },
      { icon: line("levelUp"), level },
    ],
  };
}

export function devourFact(lang: Lang, hero: HeroId): Fact {
  return {
    label: fillText(t(lang, "hero.devourNote"), {
      name: heroName(lang, hero),
      n: HEROES.devourPercent,
    }),
    parts: [{ text: percent(lang, HEROES.devourPercent) }],
  };
}
