import { HEROES } from "@o27/data";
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

export type StarRefusal = "noHero" | "maxStars" | "noCells" | "insufficient";

function starPlan(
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

export function starUpRefusal(heroes: Heroes, hero: HeroId): StarRefusal | null {
  const plan = starPlan(heroes, hero);
  return "error" in plan ? plan.error : null;
}

export function starUpHero(
  state: PlayerState,
  hero: HeroId,
): Step | { readonly error: OrderErrorCode } {
  const heroes = state.heroes;
  const plan = starPlan(heroes, hero);
  if ("error" in plan) return plan;
  const { owned, cost } = plan;
  const stars = owned.stars + 1;
  return {
    state: {
      ...state,
      heroes: {
        ...heroes,
        amber: heroes.amber - cost.amber,
        cells: { ...heroes.cells, [hero]: heroes.cells[hero] - cost.cells },
        owned: { ...heroes.owned, [hero]: { ...owned, stars } },
      },
    },
    events: [{ type: "heroStarred", at: state.now, hero, stars, ...cost }],
  };
}
