import { starUpCost } from "@o27/core";
import { heroProgress } from "@o27/core/hero-page";
import type { OwnedHero, PlayerState } from "@o27/core";
import { HEROES, HERO_SLOTS } from "@o27/data";
import type { HeroId } from "@o27/data";
import { line } from "./facts";
import type { Fact, FactIcon, LegendEntry } from "./facts";
import {
  chanceFacts,
  followedFacts,
  heroLegend,
  levelFact,
  roleFact,
  slotBonusFact,
  slotFact,
  uniqueFact,
} from "./heroFacts";
import { cellsFact } from "./heroPurse";
import { levelsGained, sourcesFact, starGains, starGauges } from "./heroGrowthFacts";
import { mealRows, mealsFor, tableOf } from "./heroMeals";
import { servesFact } from "./marchFacts";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

const DEVOUR: Fact = { label: "", parts: [{ icon: line("devour") }] };

function growthLegend(lang: Lang, state: PlayerState, hero: HeroId, owned: OwnedHero): Fact[] {
  const cost = starUpCost(hero, owned);
  const table = tableOf(lang, state, hero);
  return [
    ...(heroProgress(owned).needed === null ? [] : [sourcesFact(lang, state.tier)]),
    ...(cost === null
      ? []
      : [
          ...starGains(lang, state, hero, owned),
          ...starGauges(lang, state.heroes, hero, cost).map((gauge) => gauge.fact),
          ...followedFacts(lang, state, hero),
        ]),
    ...(table === "none" ? [] : [DEVOUR]),
    ...(typeof table === "object" ? [table.closed] : []),
  ];
}

function tableLegend(lang: Lang, state: PlayerState, eater: HeroId, eaten: HeroId | null): Fact[] {
  if (eaten !== null) {
    const rows = mealRows(lang, state, eater, eaten) ?? [];
    return [DEVOUR, ...rows.flatMap((row) => [row.head, row.eaten, row.eater])];
  }
  return mealsFor(lang, state, eater).flatMap((meal) => [
    { label: "", parts: [{ level: 1 }] },
    meal.refusal ?? levelsGained(lang, meal.levels),
  ]);
}

export function sheetLegend(
  lang: Lang,
  state: PlayerState,
  hero: HeroId,
  step: "hero" | "pick" | "preview",
  eaten: HeroId | null,
): LegendEntry[] {
  const owned = state.heroes.owned[hero];
  if (step !== "hero") {
    return heroLegend(lang, tableLegend(lang, state, hero, step === "preview" ? eaten : null));
  }
  const facts: Fact[] = [roleFact(lang, hero)];
  if (owned === undefined) {
    const cells = state.heroes.cells[hero];
    facts.push(...chanceFacts(lang, hero), cellsFact(lang, cells, cells));
    facts.push(...followedFacts(lang, state, hero));
    return heroLegend(lang, facts, [line("lock")]);
  }
  facts.push(levelFact(lang, owned.level, HEROES.maxLevel));
  for (const slot of HERO_SLOTS) {
    facts.push(slotFact(lang, slot));
    const bonus = slotBonusFact(lang, state, hero, slot);
    if (bonus !== null) facts.push(bonus);
  }
  facts.push(uniqueFact(lang, hero, owned.stars));
  const extra: FactIcon[] = [];
  if (servesFact(lang, state, hero) !== null) extra.push(line("done"));
  if (isVisible("heroGrowth", state.tier)) {
    extra.push(line("star"));
    facts.push(...growthLegend(lang, state, hero, owned));
  }
  return heroLegend(lang, facts, extra);
}
