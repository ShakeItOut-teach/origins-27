import { starUpCost } from "@o27/core";
import type { OwnedHero, PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type { HeroId } from "@o27/data";
import { line } from "./facts";
import type { Fact } from "./facts";
import { levelsGained, sourcesFact, starGains, starGauges } from "./heroGrowthFacts";
import { mealRows, mealsFor, tableOf } from "./heroMeals";
import type { Lang } from "./text";

const DEVOUR: Fact = { label: "", parts: [{ icon: line("devour") }] };

export function growthLegend(
  lang: Lang,
  state: PlayerState,
  hero: HeroId,
  owned: OwnedHero,
): Fact[] {
  const cost = starUpCost(hero, owned);
  const table = tableOf(lang, state, hero);
  return [
    ...(owned.level < HEROES.maxLevel ? [sourcesFact(lang, state.tier)] : []),
    ...(cost === null
      ? []
      : [
          ...starGains(lang, hero, owned),
          ...starGauges(lang, state.heroes, hero, cost).map((gauge) => gauge.fact),
        ]),
    ...(table === "none" ? [] : [DEVOUR]),
    ...(typeof table === "object" ? [table.closed] : []),
  ];
}

export function tableLegend(
  lang: Lang,
  state: PlayerState,
  eater: HeroId,
  eaten: HeroId | null,
): Fact[] {
  if (eaten !== null) {
    const rows = mealRows(lang, state, eater, eaten) ?? [];
    return [DEVOUR, ...rows.flatMap((row) => [row.head, row.eaten, row.eater])];
  }
  return mealsFor(lang, state, eater).flatMap((meal) => [
    { label: "", parts: [{ level: 1 }] },
    meal.refusal ?? levelsGained(lang, meal.levels),
  ]);
}
