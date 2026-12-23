import { HEROES, HERO_RARITIES } from "@o27/data";
import type { HeroId } from "@o27/data";
import { heroPower } from "./heroes";
import { isHeroAway } from "./sortie-hero";
import type { OrderErrorCode, OwnedHero, PlayerState, Step } from "./types";

export type DevourState = Pick<PlayerState, "heroes" | "sorties">;

export type DevourRefusal =
  "sameHero" | "noHero" | "notWeaker" | "heroAway" | "maxLevel" | "tooSmallMeal";

function rarityRank(hero: HeroId): number {
  return HERO_RARITIES.indexOf(HEROES.heroes[hero].rarity);
}

export function devourLevels(eater: OwnedHero, eaten: OwnedHero): number {
  const share = Math.floor(eaten.level / HEROES.devourLevelDivisor);
  return Math.min(share, HEROES.maxLevel - eater.level);
}

export interface Meal {
  readonly levels: number;
  readonly eater: OwnedHero;
  readonly eaten: OwnedHero;
}

function meal(eater: OwnedHero, eaten: OwnedHero): Meal {
  const levels = devourLevels(eater, eaten);
  const level = eater.level + levels;
  return {
    levels,
    eater: { ...eater, level, experience: level >= HEROES.maxLevel ? 0 : eater.experience },
    eaten: { level: 1, stars: Math.max(0, eaten.stars - 1), experience: 0 },
  };
}

function devourPlan(
  state: DevourState,
  eater: HeroId,
  eaten: HeroId,
): { readonly error: DevourRefusal } | Meal {
  if (eater === eaten) return { error: "sameHero" };
  const big = state.heroes.owned[eater];
  const small = state.heroes.owned[eaten];
  if (big === undefined || small === undefined) return { error: "noHero" };
  if (rarityRank(eaten) >= rarityRank(eater)) return { error: "notWeaker" };
  if (isHeroAway(state, eater) || isHeroAway(state, eaten)) return { error: "heroAway" };
  if (big.level >= HEROES.maxLevel) return { error: "maxLevel" };
  const planned = meal(big, small);
  return planned.levels <= 0 ? { error: "tooSmallMeal" } : planned;
}

export function devourRefusal(
  state: DevourState,
  eater: HeroId,
  eaten: HeroId,
): DevourRefusal | null {
  const plan = devourPlan(state, eater, eaten);
  return "error" in plan ? plan.error : null;
}

export interface HeroState extends OwnedHero {
  readonly power: number;
}

export interface MealPreview {
  readonly levels: number;
  readonly eater: { readonly before: HeroState; readonly after: HeroState };
  readonly eaten: { readonly before: HeroState; readonly after: HeroState };
}

export function devourPreview(
  state: DevourState,
  eater: HeroId,
  eaten: HeroId,
): MealPreview | null {
  const plan = devourPlan(state, eater, eaten);
  const big = state.heroes.owned[eater];
  const small = state.heroes.owned[eaten];
  if ("error" in plan || big === undefined || small === undefined) return null;
  const shown = (hero: HeroId, owned: OwnedHero): HeroState => ({
    ...owned,
    power: heroPower(hero, owned),
  });
  return {
    levels: plan.levels,
    eater: { before: shown(eater, big), after: shown(eater, plan.eater) },
    eaten: { before: shown(eaten, small), after: shown(eaten, plan.eaten) },
  };
}

export function devourHero(
  state: PlayerState,
  eater: HeroId,
  eaten: HeroId,
): Step | { readonly error: OrderErrorCode } {
  const plan = devourPlan(state, eater, eaten);
  if ("error" in plan) return plan;
  const owned = { ...state.heroes.owned, [eater]: plan.eater, [eaten]: plan.eaten };
  return {
    state: { ...state, heroes: { ...state.heroes, owned } },
    events: [
      {
        type: "heroDevoured",
        at: state.now,
        eater,
        eaten,
        levels: plan.levels,
        level: plan.eater.level,
      },
    ],
  };
}
