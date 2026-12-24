import type { Heroes } from "@o27/core";
import { HEROES, HERO_IDS, HERO_RARITIES, SEASON_DAYS } from "@o27/data";
import type { HeroId, HeroRarity } from "@o27/data";
import { playChestSeason } from "./hero-chances";
import type { ChestRhythm } from "./hero-chances";
import { payableStars } from "./heroes";

type ByRarity = Readonly<Record<HeroRarity, number>>;

export interface ChestHaul {
  readonly chests: number;
  readonly wholeHeroes: ByRarity;
  readonly ownedAtEnd: ByRarity;
  readonly starsAffordable: number;
  readonly amber: number;
  readonly firstUncommon: number | null;
  readonly firstWholeAboveCommon: number | null;
  readonly latestWholeAboveCommon: number | null;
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

function playerHaul(seed: number, rhythm: ChestRhythm, days: number): PlayerHaul {
  const whole: HeroRarity[] = [];
  let ordinary = 0;
  let firstUncommon = Infinity;
  let firstWholeAboveCommon = Infinity;
  const { heroes } = playChestSeason(seed, rhythm, days, (events) => {
    for (const event of events) {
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
  });
  return { heroes, whole, firstUncommon, firstWholeAboveCommon };
}

function reachedByAll(chest: number): number | null {
  return Number.isFinite(chest) ? chest : null;
}

function starsAffordable(heroes: Heroes): number {
  return HERO_IDS.reduce((sum, hero) => sum + payableStars(heroes, hero), 0);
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
    firstUncommon: reachedByAll(mean((haul) => haul.firstUncommon)),
    firstWholeAboveCommon: reachedByAll(mean((haul) => haul.firstWholeAboveCommon)),
    latestWholeAboveCommon: reachedByAll(
      Math.max(...hauls.map((haul) => haul.firstWholeAboveCommon)),
    ),
  };
}
