/**
 * Les chances des coffres de héros sur une saison (ADR 0135), mesurées avec les vrais tirages du
 * moteur : pour chaque joueur simulé, ses coffres ouverts dix par dix, puis, par rareté, la part
 * des joueurs qui en ont au moins un. Refaire la mesure de l'ADR : `heroChances(400, 172)`
 * (10 coffres d'arrivée et 6 par jour pendant 27 jours). Les Légendaires et les Mythiques d'une
 * saison selon le rythme des coffres (ADR 0139) : `seasonHeroes(400, farmerSchedule(nucleusOn))`.
 * Les coffres s'ouvrent par l'ordre `openHeroChest`, comme un joueur (règle B-26). Aucun ordre ne
 * donne de coffres : ils viennent des tâches du jour et du Noyau (`taskHeroChests`,
 * `nucleusHeroChests` du moteur), d'où `earnHeroChests` pour les ranger.
 */
import {
  applyOrder,
  createPlayer,
  earnHeroChests,
  nucleusHeroChests,
  taskHeroChests,
} from "@o27/core";
import type { GameEvent, PlayerState } from "@o27/core";
import { BALANCE, HEROES, HERO_RARITIES, SEASON_DAYS } from "@o27/data";
import type { HeroId, HeroRarity } from "@o27/data";

/** Ouvre des coffres par l'ordre du joueur ; `null` si l'ordre est refusé. */
function openChests(
  state: PlayerState,
): { state: PlayerState; events: readonly GameEvent[] } | null {
  const result = applyOrder(state, { type: "openHeroChest", count: HEROES.openAtOnce }, state.now);
  return result.ok ? { state: result.state, events: result.events } : null;
}

/** Les raretés qu'un joueur possède après avoir ouvert ce nombre de coffres. */
function raritiesAfter(seed: number, chests: number): Set<HeroRarity> {
  const born = createPlayer(seed, 0, 0, { worldSeed: 27, slot: 1 });
  let state: PlayerState = { ...born, heroes: { ...born.heroes, chests } };
  while (state.heroes.chests > 0) {
    const step = openChests(state);
    if (step === null) break;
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

/**
 * Le rythme des coffres d'une saison : ceux gagnés à la fin de chaque jour, cumulés (le jour 0 :
 * ceux d'arrivée), et combien de coffres de plus des tâches, plus généreux, chaque jour.
 */
export interface ChestRhythm {
  readonly chestsBy: (day: number) => number;
  readonly bonusPerDay: number;
}

/** Les coffres des tâches quand toutes sont faites chaque jour : un chacune, et celui de plus. */
const ALL_TASKS = taskHeroChests(BALANCE.quests.perDay, true);
export const ALL_TASKS_PER_DAY = ALL_TASKS.count;

/**
 * Le joueur qui fait tout : toutes ses tâches chaque jour (le coffre de plus compris), et les
 * coffres de chaque niveau du Noyau (ADR 0139), au rythme d'un robot : `nucleusOn(day)` est le
 * niveau du Noyau à la fin du jour (1 à la naissance).
 */
export function farmerSchedule(nucleusOn: (day: number) => number): ChestRhythm {
  return {
    chestsBy: (day) =>
      HEROES.arrivalChests +
      day * ALL_TASKS_PER_DAY +
      nucleusHeroChests(Math.max(1, nucleusOn(day)) - 1),
    bonusPerDay: ALL_TASKS.bonus,
  };
}

/** Ce qu'une saison donne en Légendaires et Mythiques, pour un rythme de coffres. */
export interface SeasonHeroes {
  /** Les coffres ouverts sur la saison, d'arrivée compris. */
  readonly chests: number;
  /**
   * Légendaires et Mythiques reçus en moyenne par joueur, garantis compris (un doublon compte :
   * il donne les essences d'une étoile), et ceux qui viennent du garanti tous les 50 coffres.
   */
  readonly legendaries: number;
  readonly mythics: number;
  readonly guaranteedLegendaries: number;
  readonly guaranteedMythics: number;
  /** Le jour où la moitié des joueurs a son premier Légendaire ou Mythique, par tout moyen. */
  readonly firstTopDay: number | null;
  /** Le jour où la moitié des joueurs a son premier Mythique, par tout moyen. */
  readonly firstMythicDay: number | null;
  /**
   * Les Légendaires et Mythiques formés par leurs seules cellules (« essences ») : part des
   * joueurs (en %), jour atteint par la moitié des joueurs, et les cellules du plus avancé de
   * chaque rareté en fin de saison (valeur atteinte par la moitié des joueurs, sur les 100 ou 500
   * qu'il faut).
   */
  readonly legendaryByEssences: number;
  readonly legendaryByEssencesDay: number | null;
  readonly legendaryCellsAtEnd: number;
  readonly mythicByEssences: number;
  readonly mythicByEssencesDay: number | null;
  readonly mythicCellsAtEnd: number;
}

type Top = "legendary" | "mythic";

interface PlayerTop {
  readonly count: Record<Top, number>;
  readonly guaranteed: Record<Top, number>;
  /** Le premier jour de chaque rareté, par tout moyen puis par les cellules seules. */
  readonly first: Record<Top, number>;
  readonly byCells: Record<Top, number>;
  readonly cells: Record<Top, number>;
  readonly essences: Map<HeroId, number>;
}

function topOf(hero: HeroId): Top | null {
  const rarity = HEROES.heroes[hero].rarity;
  return rarity === "legendary" || rarity === "mythic" ? rarity : null;
}

const pair = (value: number): Record<Top, number> => ({ legendary: value, mythic: value });

function gather(top: PlayerTop, hero: HeroId, cells: number, day: number): void {
  const rarity = topOf(hero);
  if (rarity === null) return;
  const gathered = (top.essences.get(hero) ?? 0) + cells;
  top.essences.set(hero, gathered);
  top.cells[rarity] = Math.max(top.cells[rarity], gathered);
  if (gathered >= HEROES.rarities[rarity].cells)
    top.byCells[rarity] = Math.min(top.byCells[rarity], day);
}

function tally(top: PlayerTop, events: readonly GameEvent[], day: number): void {
  let opened: GameEvent | undefined;
  for (const event of events) {
    if (event.type === "heroChestOpened") {
      opened = event;
      gather(top, event.hero, event.cells, day);
    }
    if (event.type !== "heroGained" && event.type !== "heroDoubled") continue;
    const rarity = topOf(event.hero);
    if (rarity === null || opened?.type !== "heroChestOpened") continue;
    top.count[rarity] += 1;
    top.first[rarity] = Math.min(top.first[rarity], day);
    if (opened.cells === 0 && opened.guaranteed) top.guaranteed[rarity] += 1;
  }
}

/** Une saison d'un joueur, jour après jour : il gagne ses coffres puis les ouvre tous. */
function playerTop(seed: number, rhythm: ChestRhythm, days: number): PlayerTop {
  const born = createPlayer(seed, 0, 0, { worldSeed: 27, slot: 1 });
  const extra = rhythm.chestsBy(0) - born.heroes.chests;
  let state: PlayerState = {
    ...born,
    heroes: { ...born.heroes, chests: born.heroes.chests + extra },
  };
  const top: PlayerTop = {
    count: pair(0),
    guaranteed: pair(0),
    first: pair(Infinity),
    byCells: pair(Infinity),
    cells: pair(0),
    essences: new Map(),
  };
  for (let day = 1; day <= days; day++) {
    const earned = rhythm.chestsBy(day) - rhythm.chestsBy(day - 1);
    state = earnHeroChests(state, earned, 0, Math.min(rhythm.bonusPerDay, earned)).state;
    while (state.heroes.chests > 0) {
      const step = openChests(state);
      if (step === null) break;
      state = step.state;
      tally(top, step.events, day);
    }
  }
  return top;
}

/** Les Légendaires et les Mythiques d'une saison de `days` jours, avec les vrais tirages. */
export function seasonHeroes(
  players: number,
  rhythm: ChestRhythm,
  days = SEASON_DAYS,
): SeasonHeroes {
  const tops = Array.from({ length: players }, (_, i) => playerTop((i + 1) * 7919, rhythm, days));
  const share = (count: number) => Math.round((count * 1000) / players) / 10;
  const mean = (pick: (top: PlayerTop) => number) =>
    Math.round((tops.reduce((sum, top) => sum + pick(top), 0) * 10) / players) / 10;
  /**
   * La valeur basse du milieu, atteinte par au moins la moitié des joueurs : un jour entier,
   * Infinity compris (ce n'est pas la médiane, qui ferait la moyenne des deux du milieu).
   */
  const halfReached = (values: readonly number[]) =>
    [...values].sort((a, b) => a - b)[Math.ceil(players / 2) - 1];
  /** Le jour où la moitié des joueurs y est arrivée ; `null` si moins de la moitié. */
  const medianDay = (pick: (top: PlayerTop) => number) => {
    const day = halfReached(tops.map(pick));
    return day === undefined || day > days ? null : day;
  };
  const reached = (pick: (top: PlayerTop) => number) =>
    share(tops.filter((top) => pick(top) <= days).length);
  return {
    chests: rhythm.chestsBy(days),
    legendaries: mean((top) => top.count.legendary),
    mythics: mean((top) => top.count.mythic),
    guaranteedLegendaries: mean((top) => top.guaranteed.legendary),
    guaranteedMythics: mean((top) => top.guaranteed.mythic),
    firstTopDay: medianDay((top) => Math.min(top.first.legendary, top.first.mythic)),
    firstMythicDay: medianDay((top) => top.first.mythic),
    legendaryByEssences: reached((top) => top.byCells.legendary),
    legendaryByEssencesDay: medianDay((top) => top.byCells.legendary),
    legendaryCellsAtEnd: halfReached(tops.map((top) => top.cells.legendary)) ?? 0,
    mythicByEssences: reached((top) => top.byCells.mythic),
    mythicByEssencesDay: medianDay((top) => top.byCells.mythic),
    mythicCellsAtEnd: halfReached(tops.map((top) => top.cells.mythic)) ?? 0,
  };
}
