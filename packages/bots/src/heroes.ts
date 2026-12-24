import { heroPower, slotAccepts } from "@o27/core";
import { devourPreview, starUpRefusal } from "@o27/core/hero-page";
import type { PlayerState } from "@o27/core";
import { HEROES, HERO_IDS, HERO_SLOTS } from "@o27/data";
import type { HeroId, HeroSlot, Order } from "@o27/data";

const LEVELS_AHEAD = 6;

function promise(state: PlayerState, hero: HeroId): number {
  const owned = state.heroes.owned[hero];
  if (owned === undefined) return -1;
  const level = Math.min(HEROES.maxLevel, owned.level + LEVELS_AHEAD);
  return heroPower(hero, { ...owned, level });
}

function strongest(state: PlayerState, slot: HeroSlot): HeroId | null {
  let best: HeroId | null = null;
  let bestPower = -1;
  for (const hero of HERO_IDS) {
    const role = HEROES.heroes[hero].role;
    if (role === "movement" || !slotAccepts(role, slot)) continue;
    const power = promise(state, hero);
    if (power > bestPower) {
      best = hero;
      bestPower = power;
    }
  }
  return best;
}

function mealOrder(state: PlayerState): Order | null {
  const { offense, defense } = state.heroes;
  if (offense === null) return null;
  const spare = HERO_IDS.filter((hero) => hero !== offense && hero !== defense);
  for (const eaten of spare) {
    if (state.heroes.owned[eaten]?.stars === 0 && devourPreview(state, offense, eaten) !== null) {
      return { type: "devourHero", eater: offense, eaten };
    }
  }
  return null;
}

/** Le prochain ordre des héros, ou `null` quand il n'y a plus rien d'utile à faire. */
export function nextHeroOrder(state: PlayerState): Order | null {
  const heroes = state.heroes;
  if (heroes.chests > 0) {
    return { type: "openHeroChest", count: Math.min(heroes.chests, HEROES.openAtOnce) };
  }
  for (const slot of HERO_SLOTS) {
    const best = strongest(state, slot);
    // Un héros mixte ne quitte pas l'autre place pour celle-ci.
    const other = slot === "offense" ? heroes.defense : heroes.offense;
    if (best !== null && best !== heroes[slot] && best !== other) {
      return { type: "assignHero", slot, hero: best };
    }
  }
  if (state.tier < HEROES.growTier) return null;
  for (const slot of HERO_SLOTS) {
    const hero = heroes[slot];
    if (hero !== null && starUpRefusal(heroes, hero) === null) return { type: "starUpHero", hero };
  }
  return mealOrder(state);
}

/**
 * Tout ce qui se ramasse à une connexion : les coffres de récompense, les quêtes faites, puis les
 * héros (ouvrir, placer, faire monter) tant qu'il y a quelque chose à faire. `state` relit la
 * partie après chaque ordre ; `send` dit si l'ordre a été accepté.
 */
export function collectRewards(state: () => PlayerState, send: (order: Order) => boolean): void {
  for (let guard = 0; guard < 6 && state().chests.length > 0; guard++) {
    send({ type: "openReward", index: 0 });
  }
  (state().quests?.items ?? []).forEach((quest, index) => {
    if (!quest.claimed && quest.progress >= quest.target) send({ type: "claimQuest", index });
  });
  for (let guard = 0; guard < 60; guard++) {
    const order = nextHeroOrder(state());
    if (order === null || !send(order)) break;
  }
}
