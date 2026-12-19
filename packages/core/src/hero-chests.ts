/**
 * Les coffres de héros (ADR 0135) : le seul hasard des héros. Chaque coffre a son tirage, fixé
 * par la graine du joueur et son numéro dans la saison : le serveur et l'appareil trouvent le
 * même, et rien ne le fait changer (ni l'heure, ni l'ordre des autres actions).
 *
 * - Un coffre d'arrivée ne donne que du Commun : un héros entier pour le premier, des cellules
 *   ensuite.
 * - Un coffre ordinaire donne un héros entier avec une petite chance (de 1 % pour le Commun à
 *   0,002 % pour le Mythique), sinon trois cellules d'un héros.
 * - Au centième coffre sans héros Peu commun ou mieux, ce héros est garanti.
 */
import { HEROES, HERO_IDS, HERO_RARITIES } from "@o27/data";
import type { HeroId, HeroRarity } from "@o27/data";
import { addCells, gainHero } from "./heroes";
import { createRng } from "./rng";
import type { Rng } from "./rng";
import type { GameEvent, Heroes, OrderErrorCode, PlayerState, Step } from "./types";

/** Ce que donne un coffre : un héros entier, ou de ses cellules. */
interface Draw {
  readonly hero: HeroId;
  readonly whole: boolean;
  readonly guaranteed: boolean;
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

/** Une rareté tirée selon des parts en pour cent (elles font 100). */
function rarityBy(rng: Rng, key: "cellsPercent" | "guaranteedPercent"): HeroRarity {
  const roll = rng.int(100);
  let seen = 0;
  for (const rarity of HERO_RARITIES) {
    seen += HEROES.rarities[rarity][key];
    if (roll < seen) return rarity;
  }
  return "common";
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

function drawChest(heroes: Heroes, rng: Rng): Draw {
  if (heroes.arrival > 0) {
    // Jamais mieux que Commun à l'arrivée ; le premier coffre donne forcément un héros.
    const first = Object.keys(heroes.owned).length === 0;
    return { hero: heroOf("common", rng), whole: first, guaranteed: false };
  }
  const whole = wholeRarity(rng);
  const due = heroes.sinceGuaranteed + 1 >= HEROES.guaranteedEvery;
  if (due && (whole === null || whole === "common")) {
    return { hero: heroOf(rarityBy(rng, "guaranteedPercent"), rng), whole: true, guaranteed: true };
  }
  if (whole !== null) return { hero: heroOf(whole, rng), whole: true, guaranteed: false };
  return { hero: heroOf(rarityBy(rng, "cellsPercent"), rng), whole: false, guaranteed: false };
}

/** Ouvre un coffre : son tirage, puis le héros ou ses cellules. */
function openOne(state: PlayerState, heroes: Heroes, events: GameEvent[]): Heroes {
  const at = state.now;
  const draw = drawChest(heroes, chestRng(state.seed, heroes.opened));
  const arrival = heroes.arrival > 0;
  const better = draw.whole && HEROES.heroes[draw.hero].rarity !== "common";
  const counted: Heroes = {
    ...heroes,
    chests: heroes.chests - 1,
    arrival: arrival ? heroes.arrival - 1 : 0,
    opened: heroes.opened + 1,
    sinceGuaranteed: better ? 0 : heroes.sinceGuaranteed + 1,
  };
  const cells = draw.whole ? 0 : HEROES.cellsPerChest;
  events.push({
    type: "heroChestOpened",
    at,
    hero: draw.hero,
    cells,
    arrival,
    guaranteed: draw.guaranteed,
  });
  return draw.whole
    ? gainHero(counted, draw.hero, at, events)
    : addCells(counted, draw.hero, cells, { at, events });
}

/** Ouvrir des coffres de héros : autant que demandé, tant qu'il en reste. */
export function openHeroChests(
  state: PlayerState,
  count: number,
): Step | { readonly error: OrderErrorCode } {
  if (state.heroes.chests === 0) return { error: "noChest" };
  const events: GameEvent[] = [];
  let heroes = state.heroes;
  const opening = Math.min(count, heroes.chests, HEROES.openAtOnce);
  for (let i = 0; i < opening; i++) heroes = openOne(state, heroes, events);
  return { state: { ...state, heroes }, events };
}

/** Des coffres de héros gagnés : rangés avec les autres, à ouvrir quand le joueur veut. */
export function earnHeroChests(state: PlayerState, count: number, at: number): Step {
  if (count <= 0) return { state, events: [] };
  return {
    state: { ...state, heroes: { ...state.heroes, chests: state.heroes.chests + count } },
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

/** Les cellules qu'il faut réunir pour former ce héros (ou lui donner une étoile). */
export function heroCellsNeeded(hero: HeroId): number {
  return HEROES.rarities[HEROES.heroes[hero].rarity].cells;
}
