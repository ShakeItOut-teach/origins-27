/**
 * Les coffres de héros (ADR 0135) : le seul hasard des héros. Chaque coffre a son tirage, fixé
 * par la graine du joueur et son numéro dans la saison : le serveur et l'appareil trouvent le
 * même, et rien ne le fait changer (ni l'heure, ni l'ordre des autres actions).
 *
 * - Un coffre d'arrivée ne donne que du Commun : un héros entier pour le premier, des cellules
 *   ensuite.
 * - Un coffre ordinaire donne un héros entier avec une petite chance (de 1 % pour le Commun à
 *   0,002 % pour le Mythique), sinon des cellules d'un héros.
 * - Au centième coffre sans héros Peu commun ou mieux, ce héros est garanti.
 * - Le Légendaire garanti (décisions du propriétaire du 19/12/2026) : chaque coffre ordinaire dont
 *   le numéro dans la saison est un multiple de `HEROES.legendaryGuaranteed.every` (les coffres
 *   d'arrivée ne comptent pas) donne un héros entier Légendaire, ou Mythique pour sa part. Il passe
 *   avant le garanti Peu commun et ne remet pas son compteur à zéro : le Peu commun vient au coffre
 *   suivant. Son hasard se tire après le tirage ordinaire de ce coffre.
 * - Le rang du coffre (ADR 0139) : ses cellules et ses accélérateurs. Un coffre d'arrivée est
 *   toujours courant ; le coffre de plus des tâches du jour tire sur une table plus généreuse
 *   (propriétaire, 19/12/2026). Il s'ouvre juste après ceux d'arrivée. Les rangs ne se tirent pas
 *   sur le tirage du coffre : le coffre de plus a son propre flux, indexé par le nombre de coffres
 *   de plus déjà ouverts, et les coffres ordinaires le leur, indexé par le nombre de coffres
 *   ordinaires ouverts sans les coffres de plus. Le joueur, qui peut prévoir les tirages, ne peut
 *   donc pas choisir le rang de son coffre de plus en choisissant quand il le gagne.
 */
import { CHEST_RANKS, HEROES, HERO_IDS, HERO_RARITIES } from "@o27/data";
import type { ChestRank, HeroId, HeroRarity } from "@o27/data";
import { addCells, gainHero } from "./heroes";
import { createRng } from "./rng";
import type { Rng } from "./rng";
import type { GameEvent, Heroes, OrderErrorCode, PlayerState, Step } from "./types";

/** Ce que donne un coffre : un héros entier, ou de ses cellules. */
interface Draw {
  readonly hero: HeroId;
  readonly whole: boolean;
  readonly guaranteed: boolean;
  /** Le Légendaire garanti : il ne remet pas le compteur du garanti Peu commun à zéro. */
  readonly legendary: boolean;
}

const MILLION = 1_000_000;

/** Le tirage du coffre numéro `opened` de ce joueur, pour toute la saison. */
function chestRng(seed: number, opened: number): Rng {
  const rng = createRng((seed ^ Math.imul(opened + 1, 0x9e3779b1) ^ 0x51ed270b) >>> 0);
  rng.next();
  rng.next();
  return rng;
}

/** Un héros de cette rareté, chacun avec la même chance. */
function heroOf(rarity: HeroRarity, rng: Rng): HeroId {
  const candidates = HERO_IDS.filter((id) => HEROES.heroes[id].rarity === rarity);
  return candidates[rng.int(candidates.length)] ?? HERO_IDS[0];
}

/** Un choix tiré selon des parts en pour cent (elles font 100) ; `fallback` si elles font moins. */
function byPercent<T>(rng: Rng, ids: readonly T[], percentOf: (id: T) => number, fallback: T): T {
  const roll = rng.int(100);
  let seen = 0;
  for (const id of ids) {
    seen += percentOf(id);
    if (roll < seen) return id;
  }
  return fallback;
}

/** Une rareté tirée selon des parts en pour cent (elles font 100). */
function rarityBy(rng: Rng, key: "cellsPercent" | "guaranteedPercent"): HeroRarity {
  return byPercent(rng, HERO_RARITIES, (rarity) => HEROES.rarities[rarity][key], "common");
}

/** Les deux flux des rangs : celui des coffres ordinaires, celui des coffres de plus. */
const ORDINARY_RANKS = 0x2c1b3c6d;
const BONUS_RANKS = 0x297a2d39;

/** Le tirage du rang numéro `index` d'un flux de rangs, pour toute la saison. */
function rankRng(seed: number, stream: number, index: number): Rng {
  const rng = createRng((seed ^ Math.imul(index + 1, 0x85ebca6b) ^ stream) >>> 0);
  rng.next();
  rng.next();
  return rng;
}

/**
 * Le rang du coffre qu'on ouvre : courant à l'arrivée ; sinon tiré sur son flux, plus généreux
 * pour le coffre de plus. Ni l'un ni l'autre ne dépend du numéro du coffre dans la saison.
 */
function rankFor(seed: number, heroes: Heroes): ChestRank {
  if (heroes.arrival > 0) return "standard";
  if (heroes.bonus > 0) {
    const rng = rankRng(seed, BONUS_RANKS, heroes.bonusOpened);
    return byPercent(rng, CHEST_RANKS, (rank) => HEROES.bonusRankPercent[rank], "standard");
  }
  const rng = rankRng(
    seed,
    ORDINARY_RANKS,
    Math.max(0, ordinaryOpened(heroes) - heroes.bonusOpened),
  );
  return byPercent(rng, CHEST_RANKS, (rank) => HEROES.chestRanks[rank].percent, "standard");
}

/** La rareté d'un héros entier, du plus rare au plus courant ; `null` : des cellules. */
function wholeRarity(rng: Rng): HeroRarity | null {
  const roll = rng.int(MILLION);
  let seen = 0;
  for (const rarity of [...HERO_RARITIES].reverse()) {
    seen += HEROES.rarities[rarity].heroPpm;
    if (roll < seen) return rarity;
  }
  return null;
}

/** Les coffres ordinaires déjà ouverts cette saison : ceux d'arrivée ne comptent pas. */
function ordinaryOpened(heroes: Heroes): number {
  return Math.max(0, heroes.opened + heroes.arrival - HEROES.arrivalChests);
}

/** Le tirage ordinaire donne-t-il déjà un Légendaire ou mieux ? */
function atLeastLegendary(rarity: HeroRarity | null): boolean {
  return rarity !== null && HERO_RARITIES.indexOf(rarity) >= HERO_RARITIES.indexOf("legendary");
}

function drawChest(heroes: Heroes, rng: Rng): Draw {
  if (heroes.arrival > 0) {
    // Jamais mieux que Commun à l'arrivée ; le premier coffre donne forcément un héros.
    const first = Object.keys(heroes.owned).length === 0;
    return { hero: heroOf("common", rng), whole: first, guaranteed: false, legendary: false };
  }
  const whole = wholeRarity(rng);
  const legendary = HEROES.legendaryGuaranteed;
  if ((ordinaryOpened(heroes) + 1) % legendary.every === 0 && !atLeastLegendary(whole)) {
    const rarity = rng.int(100) < legendary.mythicPercent ? "mythic" : "legendary";
    return { hero: heroOf(rarity, rng), whole: true, guaranteed: true, legendary: true };
  }
  const due = heroes.sinceGuaranteed + 1 >= HEROES.guaranteedEvery;
  if (due && (whole === null || whole === "common")) {
    const hero = heroOf(rarityBy(rng, "guaranteedPercent"), rng);
    return { hero, whole: true, guaranteed: true, legendary: false };
  }
  if (whole !== null) {
    return { hero: heroOf(whole, rng), whole: true, guaranteed: false, legendary: false };
  }
  const hero = heroOf(rarityBy(rng, "cellsPercent"), rng);
  return { hero, whole: false, guaranteed: false, legendary: false };
}

/** Ouvre un coffre : son tirage, son rang, puis le héros ou ses cellules. */
function openOne(state: PlayerState, heroes: Heroes, events: GameEvent[]): Heroes {
  const at = state.now;
  const rng = chestRng(state.seed, heroes.opened);
  const draw = drawChest(heroes, rng);
  const arrival = heroes.arrival > 0;
  const rank = rankFor(state.seed, heroes);
  const bonus = !arrival && heroes.bonus > 0;
  const { essences, boosts, amber } = HEROES.chestRanks[rank];
  const better = draw.whole && !draw.legendary && HEROES.heroes[draw.hero].rarity !== "common";
  const counted: Heroes = {
    ...heroes,
    amber: heroes.amber + amber,
    chests: heroes.chests - 1,
    arrival: arrival ? heroes.arrival - 1 : 0,
    bonus: bonus ? heroes.bonus - 1 : heroes.bonus,
    opened: heroes.opened + 1,
    bonusOpened: bonus ? heroes.bonusOpened + 1 : heroes.bonusOpened,
    sinceGuaranteed: better ? 0 : heroes.sinceGuaranteed + 1,
  };
  const cells = draw.whole ? 0 : essences;
  // Le héros ou les cellules d'abord, pour dire dans le coffre ce qui reste réuni ; ses
  // événements suivent celui du coffre, dans le même ordre qu'avant.
  const after: GameEvent[] = [];
  const next = draw.whole
    ? gainHero(counted, draw.hero, at, after)
    : addCells(counted, draw.hero, cells, { at, events: after });
  events.push({
    type: "heroChestOpened",
    at,
    hero: draw.hero,
    cells,
    arrival,
    guaranteed: draw.guaranteed,
    rank,
    boosts,
    amber,
    gathered: next.cells[draw.hero],
  });
  events.push(...after);
  return next;
}

/**
 * Ouvrir des coffres de héros : autant que demandé, tant qu'il en reste. Leurs accélérateurs
 * entrent ensemble, en un seul total.
 */
export function openHeroChests(
  state: PlayerState,
  count: number,
): Step | { readonly error: OrderErrorCode } {
  if (state.heroes.chests === 0) return { error: "noChest" };
  const events: GameEvent[] = [];
  let heroes = state.heroes;
  const opening = Math.min(count, heroes.chests, HEROES.openAtOnce);
  for (let i = 0; i < opening; i++) heroes = openOne(state, heroes, events);
  const boosts = events.reduce(
    (sum, event) => sum + (event.type === "heroChestOpened" ? event.boosts : 0),
    0,
  );
  if (boosts > 0) events.push({ type: "boostGained", at: state.now, count: boosts });
  return { state: { ...state, heroes, boosts: state.boosts + boosts }, events };
}

/**
 * Les coffres de héros de `tasks` tâches du jour ouvertes (ADR 0135) : un par tâche, et le coffre
 * de plus quand toutes sont faites. `bonus` : combien sont des coffres de plus.
 */
export function taskHeroChests(
  tasks: number,
  allDone: boolean,
): { readonly count: number; readonly bonus: number } {
  const bonus = allDone ? HEROES.daily.allDone : 0;
  return { count: tasks * HEROES.daily.perQuest + bonus, bonus };
}

/** Les coffres de héros gagnés en montant le Noyau de `levels` niveaux (ADR 0139). */
export function nucleusHeroChests(levels: number): number {
  return levels * HEROES.nucleusChests;
}

/**
 * Des coffres de héros gagnés : rangés avec les autres, à ouvrir quand le joueur veut. `bonus` :
 * combien d'entre eux sont des coffres de plus des tâches du jour, plus généreux.
 */
export function earnHeroChests(state: PlayerState, count: number, at: number, bonus = 0): Step {
  if (count <= 0) return { state, events: [] };
  const heroes = state.heroes;
  return {
    state: {
      ...state,
      heroes: {
        ...heroes,
        chests: heroes.chests + count,
        bonus: heroes.bonus + Math.min(Math.max(0, bonus), count),
      },
    },
    events: [{ type: "heroChestsEarned", at, count }],
  };
}

/** Les chances d'un coffre ordinaire, pour une rareté, en millionièmes. */
export interface ChestChance {
  readonly rarity: HeroRarity;
  /** Un héros entier de cette rareté. */
  readonly wholePpm: number;
  /** Des cellules d'un héros de cette rareté. */
  readonly cellsPpm: number;
}

/**
 * Ce qu'un coffre ordinaire peut donner, de la rareté la plus courante à la plus rare : les
 * chances que lit le tirage (`wholeRarity`, puis `rarityBy`), sans le garanti.
 */
export function chestChances(): readonly ChestChance[] {
  const whole = HERO_RARITIES.reduce((sum, rarity) => sum + HEROES.rarities[rarity].heroPpm, 0);
  return HERO_RARITIES.map((rarity) => ({
    rarity,
    wholePpm: HEROES.rarities[rarity].heroPpm,
    cellsPpm: ((MILLION - whole) * HEROES.rarities[rarity].cellsPercent) / 100,
  }));
}

/** Combien de coffres, au plus, avant le héros Peu commun ou mieux garanti. */
export function chestsToGuaranteed(heroes: Heroes): number {
  return Math.max(1, HEROES.guaranteedEvery - heroes.sinceGuaranteed);
}

/**
 * Combien de coffres, au plus, avant le prochain Légendaire garanti (le prochain ouvert compte 1,
 * les coffres d'arrivée encore fermés aussi).
 */
export function chestsToLegendary(heroes: Heroes): number {
  const every = HEROES.legendaryGuaranteed.every;
  return heroes.arrival + (every - (ordinaryOpened(heroes) % every));
}
