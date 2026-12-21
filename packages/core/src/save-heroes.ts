/**
 * Les héros dans la sauvegarde (version 27 de l’état, ADR 0135). Une partie d’avant n’en a aucun :
 * elle reçoit les coffres d’arrivée, comme un joueur qui vient de naître. Depuis la version 32, le
 * coffre de plus des tâches du jour est gardé à part ; avant, aucun n’attend. Depuis la version 33,
 * les coffres de plus déjà ouverts sont comptés ; avant, aucun. Une forme inattendue est refusée
 * (règle B-20). Les héros possédés s’écrivent dans l’ordre de la table : deux états égaux donnent
 * le même texte.
 */
import { HEROES, HERO_IDS, HERO_SLOTS } from "@o27/data";
import type { HeroId } from "@o27/data";
import { newHeroes } from "./heroes";
import type { Heroes, OwnedHero, PlayerState } from "./types";

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalid(): never {
  throw new TypeError("sauvegarde invalide : héros");
}

export function writeHeroes(state: PlayerState): { heroes: Heroes } {
  const heroes = state.heroes;
  const owned: Partial<Record<HeroId, OwnedHero>> = {};
  for (const hero of HERO_IDS) {
    const entry = heroes.owned[hero];
    if (entry !== undefined)
      owned[hero] = { level: entry.level, stars: entry.stars, absorbed: entry.absorbed };
  }
  return {
    heroes: {
      amber: heroes.amber,
      chests: heroes.chests,
      arrival: heroes.arrival,
      bonus: heroes.bonus,
      opened: heroes.opened,
      bonusOpened: heroes.bonusOpened,
      sinceGuaranteed: heroes.sinceGuaranteed,
      cells: Object.fromEntries(HERO_IDS.map((id) => [id, heroes.cells[id]])) as Record<
        HeroId,
        number
      >,
      owned,
      offense: heroes.offense,
      defense: heroes.defense,
    },
  };
}

function readHero(value: unknown): HeroId {
  return HERO_IDS.find((id) => id === value) ?? invalid();
}

function readOwnedHero(value: unknown): OwnedHero {
  if (!isRecord(value)) return invalid();
  const { level, stars, absorbed } = value;
  if (!isCount(level) || level < 1 || level > HEROES.maxLevel) return invalid();
  if (!isCount(stars) || stars > HEROES.maxStars || !isCount(absorbed)) return invalid();
  return { level, stars, absorbed };
}

function readOwned(value: unknown): Partial<Record<HeroId, OwnedHero>> {
  if (!isRecord(value)) return invalid();
  const owned: Partial<Record<HeroId, OwnedHero>> = {};
  for (const [key, entry] of Object.entries(value)) owned[readHero(key)] = readOwnedHero(entry);
  return owned;
}

function readSlot(value: unknown, owned: Partial<Record<HeroId, OwnedHero>>): HeroId | null {
  if (value === null) return null;
  const hero = readHero(value);
  return owned[hero] === undefined ? invalid() : hero;
}

function readCells(value: unknown): Record<HeroId, number> {
  if (!isRecord(value)) return invalid();
  return Object.fromEntries(
    HERO_IDS.map((id) => {
      const count = value[id];
      return [id, isCount(count) ? count : invalid()];
    }),
  ) as Record<HeroId, number>;
}

function readCounts(value: Record<string, unknown>, version: number) {
  const { amber, chests, arrival, opened, sinceGuaranteed } = value;
  const bonus = version >= 32 ? value.bonus : 0;
  const bonusOpened = version >= 33 ? value.bonusOpened : 0;
  if (!isCount(amber) || !isCount(chests) || !isCount(arrival) || !isCount(opened)) invalid();
  if (!isCount(sinceGuaranteed) || !isCount(bonus) || arrival + bonus > chests) invalid();
  if (!isCount(bonusOpened) || bonusOpened > opened) invalid();
  return { amber, chests, arrival, bonus, opened, bonusOpened, sinceGuaranteed };
}

/** Les héros d'une sauvegarde ; avant la version 27, ceux d'une partie neuve. */
export function readHeroes(raw: Readonly<Record<string, unknown>>): { heroes: Heroes } {
  const version = raw.version;
  if (typeof version !== "number" || version < 27) return { heroes: newHeroes() };
  const value = raw.heroes;
  if (!isRecord(value)) return invalid();
  const owned = readOwned(value.owned);
  const [offense = null, defense = null] = HERO_SLOTS.map((slot) => readSlot(value[slot], owned));
  if (offense !== null && offense === defense) invalid();
  return {
    heroes: {
      ...readCounts(value, version),
      cells: readCells(value.cells),
      owned,
      offense,
      defense,
    },
  };
}
