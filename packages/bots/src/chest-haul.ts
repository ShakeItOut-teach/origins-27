import { applyOrder, createPlayer, earnHeroChests, heroCellsNeeded } from "@o27/core";
import type { GameEvent, Heroes, PlayerState } from "@o27/core";
import { HEROES, HERO_IDS, HERO_RARITIES, SEASON_DAYS } from "@o27/data";
import type { HeroId, HeroRarity } from "@o27/data";
import type { ChestRhythm } from "./hero-chances";

type ByRarity = Readonly<Record<HeroRarity, number>>;

export interface ChestHaul {
  readonly chests: number;
  readonly wholeHeroes: ByRarity;
  readonly ownedAtEnd: ByRarity;
  readonly starsAffordable: number;
  readonly amber: number;
  readonly firstUncommon: number;
  readonly firstWholeAboveCommon: number;
  readonly latestWholeAboveCommon: number;
}

interface PlayerHaul {
  readonly heroes: Heroes;
  readonly whole: readonly HeroRarity[];
  readonly firstUncommon: number;
  readonly firstWholeAboveCommon: number;
}

const rarityOf = (hero: HeroId): HeroRarity => HEROES.heroes[hero].rarity;

function byRarity(count: (rarity: HeroRarity) => number): ByRarity {
  return Object.fromEntries(HERO_RARITIES.map((rarity) => [rarity, count(rarity)])) as Record<
    HeroRarity,
    number
  >;
}

function openWaiting(state: PlayerState): { state: PlayerState; events: readonly GameEvent[] } {
  const events: GameEvent[] = [];
  let current = state;
  while (current.heroes.chests > 0) {
    const step = applyOrder(
      current,
      { type: "openHeroChest", count: HEROES.openAtOnce },
      current.now,
    );
    if (!step.ok) throw new Error(step.error);
    current = step.state;
    events.push(...step.events);
  }
  return { state: current, events };
}

function playerHaul(seed: number, rhythm: ChestRhythm, days: number): PlayerHaul {
  let state = createPlayer(seed, 0, 0, { worldSeed: 27, slot: 1 });
  const whole: HeroRarity[] = [];
  let ordinary = 0;
  let firstUncommon = Infinity;
  let firstWholeAboveCommon = Infinity;
  for (let day = 1; day <= days; day++) {
    const before = day === 1 ? HEROES.arrivalChests : rhythm.chestsBy(day - 1);
    const earned = rhythm.chestsBy(day) - before;
    const bonus = Math.min(rhythm.bonusPerDay, earned);
    const opened = openWaiting(earnHeroChests(state, earned, 0, bonus).state);
    state = opened.state;
    for (const event of opened.events) {
      if (event.type === "heroChestOpened") {
        if (!event.arrival) ordinary += 1;
        const rarity = rarityOf(event.hero);
        if (event.cells === 0) whole.push(rarity);
        if (event.cells === 0 && rarity !== "common")
          firstWholeAboveCommon = Math.min(firstWholeAboveCommon, ordinary);
      }
      if (event.type === "heroGained" && rarityOf(event.hero) === "uncommon")
        firstUncommon = Math.min(firstUncommon, ordinary);
    }
  }
  return { heroes: state.heroes, whole, firstUncommon, firstWholeAboveCommon };
}

function starsAffordable(heroes: Heroes): number {
  return HERO_IDS.reduce(
    (sum, hero) =>
      sum + Math.min(HEROES.maxStars, Math.floor(heroes.cells[hero] / heroCellsNeeded(hero))),
    0,
  );
}

export function chestHaul(players: number, rhythm: ChestRhythm, days = SEASON_DAYS): ChestHaul {
  const hauls = Array.from({ length: players }, (_, i) => playerHaul((i + 1) * 7919, rhythm, days));
  const mean = (pick: (haul: PlayerHaul) => number): number =>
    Math.round((hauls.reduce((sum, haul) => sum + pick(haul), 0) * 100) / players) / 100;
  const owned = (haul: PlayerHaul, rarity: HeroRarity): number =>
    HERO_IDS.filter((hero) => rarityOf(hero) === rarity && haul.heroes.owned[hero] !== undefined)
      .length;
  return {
    chests: rhythm.chestsBy(days),
    wholeHeroes: byRarity((rarity) =>
      mean((haul) => haul.whole.filter((found) => found === rarity).length),
    ),
    ownedAtEnd: byRarity((rarity) => mean((haul) => owned(haul, rarity))),
    starsAffordable: mean((haul) => starsAffordable(haul.heroes)),
    amber: mean((haul) => haul.heroes.amber),
    firstUncommon: mean((haul) => haul.firstUncommon),
    firstWholeAboveCommon: mean((haul) => haul.firstWholeAboveCommon),
    latestWholeAboveCommon: Math.max(...hauls.map((haul) => haul.firstWholeAboveCommon)),
  };
}
