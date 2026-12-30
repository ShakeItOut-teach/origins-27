import { HEROES } from "@o27/data";
import type { HeroId, Order } from "@o27/data";
import { openHeroChests } from "./hero-chests";
import { followHero, poured } from "./fight-essences";
import { devourHero } from "./hero-devour";
import { starUpHero } from "./hero-stars";
import { assignHero } from "./heroes";
import type { OrderErrorCode, PlayerState, Step } from "./types";

const HERO_ORDERS = [
  "openHeroChest",
  "assignHero",
  "starUpHero",
  "devourHero",
  "followHero",
] as const;

export type HeroOrder = Extract<Order, { readonly type: (typeof HERO_ORDERS)[number] }>;

export function isHeroOrder(order: Order): order is HeroOrder {
  return HERO_ORDERS.some((type) => type === order.type);
}

function devoured(
  state: PlayerState,
  eater: HeroId,
  eaten: HeroId,
): Step | { readonly error: OrderErrorCode } {
  const meal = devourHero(state, eater, eaten);
  if ("error" in meal) return meal;
  const step = poured(meal.state, state.now);
  return { state: step.state, events: [...meal.events, ...step.events] };
}

export function heroOrder(
  state: PlayerState,
  order: HeroOrder,
): Step | { readonly error: OrderErrorCode } {
  switch (order.type) {
    case "openHeroChest":
      return openHeroChests(state, order.count);
    case "assignHero":
      return assignHero(state, order.slot, order.hero);
    case "starUpHero":
      return state.tier < HEROES.growTier ? { error: "locked" } : starUpHero(state, order.hero);
    case "devourHero":
      return state.tier < HEROES.growTier
        ? { error: "locked" }
        : devoured(state, order.eater, order.eaten);
    case "followHero":
      return followHero(state, order.hero);
  }
}
