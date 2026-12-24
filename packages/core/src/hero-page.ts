import { HEROES, HERO_RARITIES } from "@o27/data";
import type { HeroId, HeroRarity, HeroSlot } from "@o27/data";
import { MILLION, ordinaryOpened } from "./hero-chests";
import { devourPlan } from "./hero-devour";
import type { DevourRefusal, DevourState } from "./hero-devour";
import { experienceNeeded } from "./hero-growth";
import { starPlan } from "./hero-stars";
import type { StarRefusal } from "./hero-stars";
import { heroPower } from "./heroes";
import { heroSlotBonusIn } from "./stats";
import type { Heroes, OwnedHero, PlayerState } from "./types";

export type { DevourRefusal } from "./hero-devour";
export { withStar } from "./hero-stars";

export interface HeroProgress {
  readonly level: number;
  readonly maxLevel: number;
  readonly experience: number;
  readonly needed: number | null;
}

export function heroProgress(owned: OwnedHero): HeroProgress {
  const { level, experience } = owned;
  return { level, maxLevel: HEROES.maxLevel, experience, needed: experienceNeeded(level) };
}

export function starUpRefusal(heroes: Heroes, hero: HeroId): StarRefusal | null {
  const plan = starPlan(heroes, hero);
  return "error" in plan ? plan.error : null;
}

export function devourRefusal(
  state: DevourState,
  eater: HeroId,
  eaten: HeroId,
): DevourRefusal | null {
  const plan = devourPlan(state, eater, eaten);
  return "error" in plan ? plan.error : null;
}

export function canEverDevour(hero: HeroId, owned: OwnedHero): boolean {
  const weakest = HEROES.heroes[hero].rarity === HERO_RARITIES[0];
  return !weakest && owned.level < HEROES.maxLevel;
}

export function smallestMealLevel(): number {
  return HEROES.devourLevelDivisor;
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

export function slotBonusWith(
  state: PlayerState,
  slot: HeroSlot,
  hero: HeroId,
  owned: OwnedHero,
): ReturnType<typeof heroSlotBonusIn> {
  const { heroes } = state;
  const other: HeroSlot = slot === "offense" ? "defense" : "offense";
  const placed: Heroes = {
    ...heroes,
    owned: { ...heroes.owned, [hero]: owned },
    ...(heroes[other] === hero ? { [other]: null } : {}),
    [slot]: hero,
  };
  return heroSlotBonusIn({ ...state, heroes: placed }, slot);
}

export interface ChestChance {
  readonly rarity: HeroRarity;
  readonly wholePpm: number;
  readonly cellsPpm: number;
}

function guaranteedPpm(
  rarity: HeroRarity,
  floor: HeroRarity,
  percentOf: (one: HeroRarity) => number,
): number {
  const kept = HERO_RARITIES.slice(HERO_RARITIES.indexOf(floor));
  const natural = kept.reduce((sum, one) => sum + HEROES.rarities[one].heroPpm, 0);
  const drawn = kept.includes(rarity) ? HEROES.rarities[rarity].heroPpm : 0;
  return drawn + ((MILLION - natural) * percentOf(rarity)) / 100;
}

function legendaryPercent(rarity: HeroRarity): number {
  const { mythicPercent } = HEROES.legendaryGuaranteed;
  if (rarity === "mythic") return mythicPercent;
  return rarity === "legendary" ? 100 - mythicPercent : 0;
}

export function chestChances(): readonly ChestChance[] {
  const { rarities, guaranteedEvery, legendaryGuaranteed } = HEROES;
  const { every } = legendaryGuaranteed;
  const uncommonChests = every / guaranteedEvery - 1;
  const plainChests = every - uncommonChests - 1;
  const whole = HERO_RARITIES.reduce((sum, rarity) => sum + rarities[rarity].heroPpm, 0);
  return HERO_RARITIES.map((rarity) => {
    const { heroPpm, cellsPercent } = rarities[rarity];
    const uncommon = guaranteedPpm(rarity, "uncommon", (one) => rarities[one].guaranteedPercent);
    const legendary = guaranteedPpm(rarity, "legendary", legendaryPercent);
    return {
      rarity,
      wholePpm: (plainChests * heroPpm + uncommonChests * uncommon + legendary) / every,
      cellsPpm: (plainChests * (MILLION - whole) * cellsPercent) / 100 / every,
    };
  });
}

export function chestsToLegendary(heroes: Heroes): number {
  const every = HEROES.legendaryGuaranteed.every;
  return heroes.arrival + (every - (ordinaryOpened(heroes) % every));
}
