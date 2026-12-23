import { HEROES } from "@o27/data";
import type { HeroId } from "@o27/data";
import type { Heroes, OrderErrorCode, OwnedHero, PlayerState, Step } from "./types";

export function levelUpCost(hero: HeroId, owned: OwnedHero): number | null {
  if (owned.level >= HEROES.maxLevel) return null;
  return HEROES.rarities[HEROES.heroes[hero].rarity].amberPerLevel * owned.level;
}

function levelUpPlan(
  heroes: Heroes,
  hero: HeroId,
):
  | { readonly error: "noHero" | "maxLevel" | "insufficient" }
  | { readonly owned: OwnedHero; readonly amber: number } {
  const owned = heroes.owned[hero];
  if (owned === undefined) return { error: "noHero" };
  const amber = levelUpCost(hero, owned);
  if (amber === null) return { error: "maxLevel" };
  return heroes.amber < amber ? { error: "insufficient" } : { owned, amber };
}

export function levelUpRefusal(
  heroes: Heroes,
  hero: HeroId,
): "noHero" | "maxLevel" | "insufficient" | null {
  const plan = levelUpPlan(heroes, hero);
  return "error" in plan ? plan.error : null;
}

export function levelUpHero(
  state: PlayerState,
  hero: HeroId,
): Step | { readonly error: OrderErrorCode } {
  const heroes = state.heroes;
  const plan = levelUpPlan(heroes, hero);
  if ("error" in plan) return { error: plan.error };
  const { owned, amber } = plan;
  const level = owned.level + 1;
  return {
    state: {
      ...state,
      heroes: {
        ...heroes,
        amber: heroes.amber - amber,
        owned: { ...heroes.owned, [hero]: { ...owned, level } },
      },
    },
    events: [{ type: "heroLeveled", at: state.now, hero, level, amber }],
  };
}
