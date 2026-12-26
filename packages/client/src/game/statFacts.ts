/**
 * Un effet en icônes (G-60, « en règle générale ») : ce que donne une recherche ou un héros se dit
 * par l'icône de ce qu'il touche et son chiffre, la phrase gardée pour les lecteurs d'écran. Une
 * durée est l'icône de ce qui dure, suivie du chronomètre ; un coût, celle du coût.
 */
import type { PlayerState } from "@o27/core";
import { BALANCE, STAT_NAME_KEYS } from "@o27/data";
import type { EvolutionId, StatId } from "@o27/data";
import { line } from "./facts";
import type { Fact, FactLine, FactPart, LegendWords } from "./facts";
import { evolutionEffect, evolutionSteps, shownSteps, signedPercent } from "./researchTree";
import { fillText, formatCount, formatTenths, translate } from "./text";
import type { Lang } from "./text";

/** Les icônes de chaque effet : deux effets n'ont jamais les mêmes (G-04). */
export const STAT_ICONS = {
  tapYield: ["tap"],
  storage: ["storage"],
  sugarProduction: ["sugar"],
  bricksProduction: ["bricks"],
  buildTime: ["build", "time"],
  buildCost: ["build", "price"],
  defense: ["defense"],
  upkeep: ["upkeep"],
  travelTime: ["route", "time"],
  huntProteins: ["proteins"],
  carry: ["carry"],
  trainTime: ["cells", "time"],
  attack: ["attack"],
  gather: ["harvest"],
  losses: ["fallen"],
  heroAttack: ["heroes", "attack"],
  heroDefense: ["heroes", "defense"],
  heroSpeed: ["heroes", "route"],
} as const satisfies Readonly<Record<StatId, readonly FactLine[]>>;

export const STAT_WORDS: LegendWords = { harvest: "stat.gather" };

/** Les icônes d'un effet, sans chiffre. */
export function statParts(stat: StatId): FactPart[] {
  return STAT_ICONS[stat].map((name) => ({ icon: line(name) }));
}

/**
 * Un effet : ses icônes, puis son chiffre ; s'il change au niveau suivant, le chiffre d'après
 * suit la flèche. `label` : la phrase entière, pour les lecteurs d'écran.
 */
export function statFact(label: string, stat: StatId, value: string, next?: string): Fact {
  const parts: FactPart[] = [...statParts(stat), { text: value }];
  return {
    label,
    parts: next === undefined ? parts : [...parts, { icon: line("then"), text: next }],
  };
}

function changed(
  lang: Lang,
  [from, to]: readonly [string, string],
  [before, after]: readonly [FactPart, FactPart],
  head: FactPart,
): Fact {
  const { name } = head;
  const a =
    name === undefined
      ? from
      : fillText(translate(lang, "story.spy.lootItem"), { what: name, n: from });
  return {
    label: from === to ? a : fillText(translate(lang, "hero.becomes"), { a, b: to }),
    parts: [{ ...head, ...before }, ...(from === to ? [] : [{ icon: line("then"), ...after }])],
  };
}

export function changeFact(lang: Lang, from: string, to: string, head: FactPart = {}): Fact {
  return changed(lang, [from, to], [{ text: from }, { text: to }], head);
}

export function levelChangeFact(lang: Lang, from: number, to: number, head: FactPart = {}): Fact {
  const said = [formatCount(from, lang), formatCount(to, lang)] as const;
  return changed(lang, said, [{ level: from }, { level: to }], head);
}

function statText(lang: Lang, stat: StatId, down: boolean, n: string): string {
  return fillText(translate(lang, down ? "hero.bonusDown" : "hero.bonusUp"), {
    stat: translate(lang, STAT_NAME_KEYS[stat]),
    n,
  });
}

export function bonusText(lang: Lang, stat: StatId, percent: number): string {
  return statText(lang, stat, percent < 0, formatCount(Math.abs(percent), lang));
}

export function bonusFact(lang: Lang, stat: StatId, percent: number): Fact {
  return statFact(bonusText(lang, stat, percent), stat, signedPercent(lang, percent));
}

export function heroBonusSigned(lang: Lang, hundredths: number): string {
  return fillText(translate(lang, hundredths < 0 ? "tree.percent.down" : "tree.percent.up"), {
    n: formatTenths(hundredths, lang),
  });
}

export function heroBonusText(lang: Lang, stat: StatId, hundredths: number): string {
  return statText(lang, stat, hundredths < 0, formatTenths(hundredths, lang));
}

export function heroBonusFact(lang: Lang, stat: StatId, hundredths: number): Fact {
  return statFact(heroBonusText(lang, stat, hundredths), stat, heroBonusSigned(lang, hundredths));
}

/** L'effet d'une évolution en icônes : ce qu'elle donne, puis ce que donnera le niveau suivant. */
export function evolutionEffectFact(state: PlayerState, lang: Lang, id: EvolutionId): Fact {
  const steps = evolutionSteps(state, id);
  const { now, next } = shownSteps(steps.now, steps.next);
  const stat = BALANCE.evolutions[id].stat;
  const label = evolutionEffect(state, lang, id);
  if (next === null) return statFact(label, stat, signedPercent(lang, now));
  return statFact(label, stat, signedPercent(lang, now), signedPercent(lang, next));
}
