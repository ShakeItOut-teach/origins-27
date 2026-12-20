/**
 * La légende du « ? » des repères de l'en-tête (G-60) : les icônes de leurs comptes à rebours, une
 * fois chacune, avec les mots de cet écran — la prochaine frappe, la crise qui arrive (le sens des
 * dessins ne change pas, G-04). Calculée seulement quand on l'ouvre (F-16).
 */
import { legendOf, line } from "./facts";
import type { LegendEntry, LegendWords } from "./facts";
import type { Lang } from "./text";

/** Les icônes d'un compte à rebours de repère. */
export type RailIcon = "approach" | "time" | "attack";

const RAIL_WORDS: LegendWords = {
  attack: "legend.nextStrike",
  approach: "legend.crisisSoon",
};

export function railLegend(lang: Lang, icons: readonly (RailIcon | undefined)[]): LegendEntry[] {
  const shown = icons.flatMap((icon) => (icon === undefined ? [] : [line(icon)]));
  return legendOf(lang, shown, undefined, RAIL_WORDS);
}
