import { HEROES, HERO_IDS } from "@o27/data";
import type { HeroId } from "@o27/data";
import { heroCellsNeeded } from "./heroes";
import type { Heroes, OrderErrorCode, OwnedHero, PlayerState, Step } from "./types";

export interface StarCost {
  readonly cells: number;
  readonly amber: number;
}

export function starUpCost(hero: HeroId, owned: OwnedHero): StarCost | null {
  if (owned.stars >= HEROES.maxStars) return null;
  const { amberPerStar } = HEROES.rarities[HEROES.heroes[hero].rarity];
  return { cells: heroCellsNeeded(hero), amber: amberPerStar * (owned.stars + 1) };
}

export function withStar(owned: OwnedHero): OwnedHero {
  return { ...owned, stars: owned.stars + 1 };
}

export type StarRefusal = "noHero" | "maxStars" | "noCells" | "insufficient";

export function starPlan(
  heroes: Heroes,
  hero: HeroId,
): { readonly error: StarRefusal } | { readonly owned: OwnedHero; readonly cost: StarCost } {
  const owned = heroes.owned[hero];
  if (owned === undefined) return { error: "noHero" };
  const cost = starUpCost(hero, owned);
  if (cost === null) return { error: "maxStars" };
  if (heroes.cells[hero] < cost.cells) return { error: "noCells" };
  return heroes.amber < cost.amber ? { error: "insufficient" } : { owned, cost };
}

export function payableStars(heroes: Heroes): number {
  const prices = HERO_IDS.flatMap((hero) => {
    const owned = heroes.owned[hero];
    if (owned === undefined) return [];
    const lots = Math.floor(heroes.cells[hero] / heroCellsNeeded(hero));
    const missing = HEROES.maxStars - owned.stars;
    return Array.from({ length: Math.max(0, Math.min(lots, missing)) }, (_, done) => {
      const next = { ...owned, stars: owned.stars + done };
      return starUpCost(hero, next)?.amber ?? Infinity;
    });
  }).sort((a, b) => a - b);
  let left = heroes.amber;
  let stars = 0;
  for (const price of prices) {
    if (price > left) break;
    left -= price;
    stars += 1;
  }
  return stars;
}

export function starsInOrder(heroes: Heroes): readonly HeroId[] {
  return HERO_IDS.flatMap((hero) => {
    const owned = heroes.owned[hero];
    const cost = owned === undefined ? null : starUpCost(hero, owned);
    if (cost === null) return [];
    const near = Math.min(1, heroes.cells[hero] / cost.cells);
    return [{ hero, near: near + Math.min(1, heroes.amber / cost.amber), amber: cost.amber }];
  })
    .sort((a, b) => b.near - a.near || a.amber - b.amber)
    .map(({ hero }) => hero);
}

export function starUpHero(
  state: PlayerState,
  hero: HeroId,
): Step | { readonly error: OrderErrorCode } {
  const heroes = state.heroes;
  const plan = starPlan(heroes, hero);
  if ("error" in plan) return plan;
  const { owned, cost } = plan;
  const starred = withStar(owned);
  return {
    state: {
      ...state,
      heroes: {
        ...heroes,
        amber: heroes.amber - cost.amber,
        cells: { ...heroes.cells, [hero]: heroes.cells[hero] - cost.cells },
        owned: { ...heroes.owned, [hero]: starred },
      },
    },
    events: [{ type: "heroStarred", at: state.now, hero, stars: starred.stars, ...cost }],
  };
}
