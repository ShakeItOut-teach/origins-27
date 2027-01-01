import { heroCellsNeeded, heroPower, questReady, slotAccepts } from "@o27/core";
import {
  devourPreview,
  essencesOf,
  essencesOpen,
  essencesWanted,
  followRefusal,
  starUpCost,
  starUpRefusal,
} from "@o27/core/hero-page";
import type { Heroes, PlayerState } from "@o27/core";
import { HEROES, HERO_IDS, HERO_RARITIES, HERO_SLOTS } from "@o27/data";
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

export function payableStars(heroes: Heroes, hero: HeroId): number {
  const payable = Math.floor(heroes.cells[hero] / heroCellsNeeded(hero));
  return Math.min(HEROES.maxStars, (heroes.owned[hero]?.stars ?? 0) + payable);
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

export function starWaitsEssences({ heroes }: PlayerState): boolean {
  const { followed } = essencesOf(heroes);
  const owned = followed === null ? undefined : heroes.owned[followed];
  if (followed === null || owned === undefined) return false;
  const cost = starUpCost(followed, owned);
  const placed = HERO_SLOTS.some((slot) => heroes[slot] === followed);
  return (
    placed && cost !== null && heroes.cells[followed] < cost.cells && heroes.amber >= cost.amber
  );
}

export function followOrder(state: PlayerState): Order | null {
  const { heroes } = state;
  if (!essencesOpen(state)) return null;
  const rank = (hero: HeroId) => HERO_RARITIES.indexOf(HEROES.heroes[hero].rarity);
  const placed = (hero: HeroId) => Number(HERO_SLOTS.some((slot) => heroes[slot] === hero));
  const short = (hero: HeroId) => placed(hero) * Number(starUpRefusal(heroes, hero) === "noCells");
  const [hero] = HERO_IDS.filter((one) => followRefusal(heroes, one) === null).sort(
    (one, other) =>
      short(other) - short(one) ||
      rank(other) - rank(one) ||
      placed(other) - placed(one) ||
      essencesWanted(heroes, one) - essencesWanted(heroes, other),
  );
  if (hero === undefined || hero === essencesOf(heroes).followed) return null;
  return { type: "followHero", hero };
}

/** Le prochain ordre des héros, ou `null` quand il n'y a plus rien d'utile à faire. */
export function nextHeroOrder(state: PlayerState): Order | null {
  const heroes = state.heroes;
  if (heroes.chests > 0 && state.organelles.symbiosome > 0) {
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
  return followOrder(state) ?? mealOrder(state);
}

export function collectRewards(state: () => PlayerState, send: (order: Order) => boolean): void {
  for (let guard = 0; guard < 6 && state().chests.length > 0; guard++) {
    send({ type: "openReward", index: 0 });
  }
  (state().quests?.items ?? []).forEach((quest, index) => {
    if (questReady(quest)) send({ type: "claimQuest", index });
  });
  for (let guard = 0; guard < 60; guard++) {
    const order = nextHeroOrder(state());
    if (order === null || !send(order)) break;
  }
}
