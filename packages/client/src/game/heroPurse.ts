import { line, signed } from "./facts";
import type { Fact } from "./facts";
import { countOf, fillText, formatCount, translate } from "./text";
import type { Lang } from "./text";

export function amberFact(lang: Lang, amber: number, max?: number): Fact {
  const text = max === undefined ? formatCount(amber, lang) : countOf(lang, amber, max);
  return {
    label: fillText(translate(lang, "hero.amber"), { n: text }),
    parts: [{ icon: line("amber"), text }],
  };
}

export function gainedAmberFact(lang: Lang, n: number): Fact {
  return {
    label: fillText(translate(lang, "hero.summaryAmber"), { n }),
    parts: [{ icon: line("amber"), text: signed(lang, n) }],
  };
}

export function cellsFact(lang: Lang, n: number, max: number): Fact {
  return {
    label: fillText(translate(lang, "hero.cellsOf"), {
      n: formatCount(n, lang),
      max: formatCount(max, lang),
    }),
    parts: [{ icon: line("heroCells"), text: countOf(lang, n, max) }],
  };
}
