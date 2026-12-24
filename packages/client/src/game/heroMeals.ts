import {
  canEverDevour,
  devourPreview,
  devourRefusal,
  smallestMealLevel,
} from "@o27/core/hero-page";
import type { PlayerState } from "@o27/core";
import type { DevourRefusal, HeroState } from "@o27/core/hero-page";
import { HERO_IDS } from "@o27/data";
import type { HeroId, TextKey } from "@o27/data";
import { line } from "./facts";
import type { Fact } from "./facts";
import { awayFact } from "./heroAway";
import { heroName } from "./heroView";
import { changeFact } from "./statFacts";
import { fillText, formatCount, translate } from "./text";
import type { Lang } from "./text";

export interface Meal {
  readonly hero: HeroId;
  readonly levels: number;
  readonly refusal: Fact | null;
}

const NOT_ON_THE_TABLE: readonly (DevourRefusal | null)[] = ["sameHero", "noHero", "notWeaker"];

const said = (label: string): Fact => ({ label, parts: [{ name: label }] });

function reasonOf(
  lang: Lang,
  state: PlayerState,
  heroes: readonly HeroId[],
  refusal: DevourRefusal | null,
): Fact | null {
  if (refusal === "maxLevel") return said(translate(lang, "hero.levelMax"));
  if (refusal === "tooSmallMeal") {
    return said(fillText(translate(lang, "hero.devourSmall"), { n: smallestMealLevel() }));
  }
  if (refusal !== "heroAway") return null;
  return heroes.map((hero) => awayFact(lang, state, hero)).find((fact) => fact !== null) ?? null;
}

export function mealsFor(lang: Lang, state: PlayerState, eater: HeroId): Meal[] {
  return HERO_IDS.flatMap((hero) => {
    const refusal = devourRefusal(state, eater, hero);
    if (NOT_ON_THE_TABLE.includes(refusal)) return [];
    return [
      {
        hero,
        levels: devourPreview(state, eater, hero)?.levels ?? 0,
        refusal: reasonOf(lang, state, [hero, eater], refusal),
      },
    ];
  }).sort((a, b) => b.levels - a.levels);
}

export function mealIsOff(state: PlayerState, eater: HeroId, eaten: HeroId): boolean {
  return devourRefusal(state, eater, eaten) !== null;
}

export type Table = "none" | "open" | { readonly closed: Fact; readonly chests?: true };

export function tableOf(lang: Lang, state: PlayerState, eater: HeroId): Table {
  const owned = state.heroes.owned[eater];
  if (owned === undefined || !canEverDevour(eater, owned)) return "none";
  const away = awayFact(lang, state, eater);
  if (away !== null) return { closed: away };
  return mealsFor(lang, state, eater).length > 0
    ? "open"
    : { closed: said(translate(lang, "hero.devourNone")), chests: true };
}

export interface MealRow {
  readonly id: "level" | "star" | "force";
  readonly head: Fact;
  readonly eaten: Fact;
  readonly eater: Fact;
}

export function mealRows(
  lang: Lang,
  state: PlayerState,
  eater: HeroId,
  eaten: HeroId,
): MealRow[] | null {
  const meal = devourPreview(state, eater, eaten);
  if (meal === null) return null;
  const n = (value: number): string => formatCount(value, lang);
  const heads = {
    level: {
      label: translate(lang, "label.level"),
      parts: [{ name: translate(lang, "label.level") }],
    },
    star: { label: translate(lang, "legend.star"), parts: [{ icon: line("star") }] },
    force: {
      label: translate(lang, "hero.force"),
      parts: [{ name: translate(lang, "hero.force") }],
    },
  } as const satisfies Record<MealRow["id"], Fact>;
  const row = (id: MealRow["id"], read: (side: HeroState) => number): MealRow => ({
    id,
    head: heads[id],
    eaten: changeFact(lang, n(read(meal.eaten.before)), n(read(meal.eaten.after))),
    eater: changeFact(lang, n(read(meal.eater.before)), n(read(meal.eater.after))),
  });
  return [
    row("level", (side) => side.level),
    ...(meal.eaten.before.stars > 0 ? [row("star", (side) => side.stars)] : []),
    row("force", (side) => side.power),
  ];
}

export function mealWarning(lang: Lang, state: PlayerState, eater: HeroId, eaten: HeroId): string {
  const meal = devourPreview(state, eater, eaten);
  if (meal === null) return "";
  const { before, after } = meal.eaten;
  const key: TextKey = before.stars > after.stars ? "hero.devourWarnStar" : "hero.devourWarn";
  return fillText(translate(lang, key), { name: heroName(lang, eaten), level: after.level });
}
