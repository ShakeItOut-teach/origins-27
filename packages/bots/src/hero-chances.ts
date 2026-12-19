/**
 * Les chances des coffres de héros sur une saison (ADR 0135), mesurées avec les vrais tirages du
 * moteur : pour chaque joueur simulé, ses coffres ouverts dix par dix, puis, par rareté, la part
 * des joueurs qui en ont au moins un. Refaire la mesure de l'ADR : `heroChances(400, 172)`
 * (10 coffres d'arrivée et 6 par jour pendant 27 jours). Le Légendaire et le Mythique selon le
 * rythme des coffres (ADR 0139) : `seasonTop(400, ALL_TASKS)`, `seasonTop(400, ONE_TASK_MISSED)`.
 */
import { createPlayer, openHeroChests } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, HEROES, HERO_RARITIES } from "@o27/data";
import type { HeroId, HeroRarity } from "@o27/data";

/** Les raretés qu'un joueur possède après avoir ouvert ce nombre de coffres. */
function raritiesAfter(seed: number, chests: number): Set<HeroRarity> {
  const born = createPlayer(seed, 0, 0, { worldSeed: 27, slot: 1 });
  let state: PlayerState = { ...born, heroes: { ...born.heroes, chests } };
  while (state.heroes.chests > 0) {
    const step = openHeroChests(state, HEROES.openAtOnce);
    if ("error" in step) break;
    state = step.state;
  }
  const owned = Object.keys(state.heroes.owned) as HeroId[];
  return new Set(owned.map((hero) => HEROES.heroes[hero].rarity));
}

/** Pour chaque rareté, la part des joueurs (en %) qui en ont au moins un. */
export function heroChances(players: number, chests: number): Record<HeroRarity, number> {
  const counts = Object.fromEntries(HERO_RARITIES.map((rarity) => [rarity, 0])) as Record<
    HeroRarity,
    number
  >;
  for (let player = 1; player <= players; player++) {
    for (const rarity of raritiesAfter(player * 7919, chests)) counts[rarity] += 1;
  }
  const share = (count: number) => Math.round((count * 1000) / players) / 10;
  return Object.fromEntries(
    HERO_RARITIES.map((rarity) => [rarity, share(counts[rarity])]),
  ) as Record<HeroRarity, number>;
}

/** Les coffres de héros gagnés à la fin d'un jour de saison, d'arrivée compris. */
export type ChestSchedule = (day: number) => number;

/** Le joueur qui fait toutes ses tâches chaque jour : un coffre chacune, et celui de plus. */
export const ALL_TASKS: ChestSchedule = (day) =>
  HEROES.arrivalChests +
  day * (BALANCE.quests.perDay * HEROES.daily.perQuest + HEROES.daily.allDone);

/**
 * Le joueur moyen : une tâche manquée chaque jour, donc jamais le coffre de plus. C'est un peu
 * plus que le robot « dix connexions par jour » (109 coffres sur la saison, graine 7).
 */
export const ONE_TASK_MISSED: ChestSchedule = (day) =>
  HEROES.arrivalChests + day * (BALANCE.quests.perDay - 1) * HEROES.daily.perQuest;

/** Ce qu'une saison donne en héros rares, pour un rythme de coffres. */
export interface SeasonTop {
  /** Part des joueurs (en %) qui ont un Légendaire en fin de saison. */
  readonly legendary: number;
  /** Part des joueurs (en %) qui ont un Mythique en fin de saison. */
  readonly mythic: number;
  /** Part des joueurs (en %) qui ont l'un ou l'autre. */
  readonly top: number;
  /** Le jour où la moitié des joueurs a déjà l'un ou l'autre ; `null` si moins de la moitié. */
  readonly medianDay: number | null;
}

/** Le premier coffre (compté depuis l'arrivée) après lequel le joueur a cette rareté. */
function firstChestWith(seed: number, chests: number): Record<"legendary" | "mythic", number> {
  const born = createPlayer(seed, 0, 0, { worldSeed: 27, slot: 1 });
  let state: PlayerState = { ...born, heroes: { ...born.heroes, chests } };
  const first = { legendary: Infinity, mythic: Infinity };
  for (let chest = 1; chest <= chests; chest++) {
    const step = openHeroChests(state, 1);
    if ("error" in step) break;
    state = step.state;
    for (const hero of Object.keys(state.heroes.owned) as HeroId[]) {
      const rarity = HEROES.heroes[hero].rarity;
      if (rarity === "legendary" || rarity === "mythic") {
        first[rarity] = Math.min(first[rarity], chest);
      }
    }
  }
  return first;
}

/** Les héros Légendaire et Mythique d'une saison de `days` jours, avec les vrais tirages. */
export function seasonTop(players: number, schedule: ChestSchedule, days = 27): SeasonTop {
  const total = schedule(days);
  const dayOf = (chest: number): number => {
    let day = 1;
    while (day < days && schedule(day) < chest) day++;
    return day;
  };
  const firsts = Array.from({ length: players }, (_, i) => firstChestWith((i + 1) * 7919, total));
  const share = (count: number) => Math.round((count * 1000) / players) / 10;
  const tops = firsts
    .map((first) => Math.min(first.legendary, first.mythic))
    .filter((chest) => chest <= total)
    .sort((a, b) => a - b);
  const median = tops[Math.ceil(players / 2) - 1];
  return {
    legendary: share(firsts.filter((first) => first.legendary <= total).length),
    mythic: share(firsts.filter((first) => first.mythic <= total).length),
    top: share(tops.length),
    medianDay: median === undefined ? null : dayOf(median),
  };
}
