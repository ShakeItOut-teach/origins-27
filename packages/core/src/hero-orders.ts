/**
 * Les ordres des héros (ADR 0135) : ouvrir des coffres, placer, faire monter, dévorer. Tant que
 * l'écran n'existe pas, ils attendent dans `UNOPENED_ORDERS` (ADR 0077) : seuls les robots et les
 * tests les jouent, avec l'aperçu. Monter et dévorer attendent aussi le palier de leur contenu.
 */
import { HEROES } from "@o27/data";
import type { Order } from "@o27/data";
import { openHeroChests } from "./hero-chests";
import { assignHero, devourHero, levelUpHero } from "./heroes";
import type { OrderErrorCode, PlayerState, Step } from "./types";

const HERO_ORDERS = ["openHeroChest", "assignHero", "levelUpHero", "devourHero"] as const;

export type HeroOrder = Extract<Order, { readonly type: (typeof HERO_ORDERS)[number] }>;

/** Les types d'ordres des héros. */
export const HERO_ORDER_TYPES: readonly Order["type"][] = HERO_ORDERS;

export function isHeroOrder(order: Order): order is HeroOrder {
  return HERO_ORDERS.some((type) => type === order.type);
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
    case "levelUpHero":
      return state.tier < HEROES.growTier ? { error: "locked" } : levelUpHero(state, order.hero);
    case "devourHero":
      return state.tier < HEROES.growTier
        ? { error: "locked" }
        : devourHero(state, order.eater, order.eaten);
  }
}
