import { line } from "./facts";
import type { Fact } from "./facts";
import { countOf, fillText, formatCount, translate } from "./text";
import type { Lang } from "./text";

export function amberFact(lang: Lang, amber: number): Fact {
  return {
    label: fillText(translate(lang, "hero.amber"), { n: formatCount(amber, lang) }),
    parts: [{ icon: line("amber"), text: formatCount(amber, lang) }],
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
