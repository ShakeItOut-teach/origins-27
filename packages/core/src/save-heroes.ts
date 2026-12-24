/**
 * Les héros dans la sauvegarde (version 27 de l’état, ADR 0135). Une partie d’avant n’en a aucun :
 * elle reçoit les coffres d’arrivée, comme un joueur qui vient de naître. Depuis la version 32, le
 * coffre de plus des tâches du jour est gardé à part ; avant, aucun n’attend. Depuis la version 33,
 * les coffres de plus déjà ouverts sont comptés ; avant, aucun. Une forme inattendue est refusée
 * (règle B-20). Les héros possédés s’écrivent dans l’ordre de la table : deux états égaux donnent
 * le même texte.
 */
import { HEROES, HERO_IDS, HERO_SLOTS } from "@o27/data";
import type { HeroId, HeroRarity } from "@o27/data";
import { newHeroes } from "./heroes";
import type { Heroes, OwnedHero, PlayerState } from "./types";

const FORMER_LEVEL_STRENGTH: Readonly<Record<HeroRarity, number>> = {
  common: 6,
  uncommon: 8,
  rare: 10,
  epic: 12,
  legendary: 14,
  mythic: 18,
};
const FORMER_AMBER_PER_STRENGTH = 2;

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
      owned[hero] = { level: entry.level, stars: entry.stars, experience: entry.experience };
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
      ...(heroes.leviathanDay === undefined ? {} : { leviathanDay: heroes.leviathanDay }),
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
  const { level, stars, experience } = value;
  if (!isCount(level) || level < 1 || level > HEROES.maxLevel) return invalid();
  if (!isCount(stars) || stars > HEROES.maxStars || !isCount(experience)) return invalid();
  return { level, stars, experience };
}

type OwnedHeroes = Partial<Record<HeroId, OwnedHero>>;

function readFormerHero(
  hero: HeroId,
  value: unknown,
): { readonly entry: OwnedHero; readonly amber: number } {
  if (!isRecord(value) || !isCount(value.absorbed)) return invalid();
  const { level, stars } = readOwnedHero({ ...value, experience: 0 });
  const perLevel = FORMER_LEVEL_STRENGTH[HEROES.heroes[hero].rarity];
  const levels = Math.min(HEROES.maxLevel - level, Math.ceil(value.absorbed / perLevel));
  const left = Math.max(0, value.absorbed - levels * perLevel);
  return {
    entry: { level: level + levels, stars, experience: 0 },
    amber: left * FORMER_AMBER_PER_STRENGTH,
  };
}

function readOwned(
  value: unknown,
  version: number,
): { readonly owned: OwnedHeroes; readonly amber: number } {
  if (!isRecord(value)) return invalid();
  const owned: OwnedHeroes = {};
  let amber = 0;
  for (const [key, raw] of Object.entries(value)) {
    const hero = readHero(key);
    if (version >= 36) owned[hero] = readOwnedHero(raw);
    else {
      const former = readFormerHero(hero, raw);
      owned[hero] = former.entry;
      amber += former.amber;
    }
  }
  return { owned, amber };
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
  const { amber, chests, arrival, opened, sinceGuaranteed, leviathanDay } = value;
  const bonus = version >= 32 ? value.bonus : 0;
  const bonusOpened = version >= 33 ? value.bonusOpened : 0;
  if (!isCount(amber) || !isCount(chests) || !isCount(arrival) || !isCount(opened)) invalid();
  if (!isCount(sinceGuaranteed) || !isCount(bonus) || arrival + bonus > chests) invalid();
  if (
    !isCount(bonusOpened) ||
    bonusOpened > opened ||
    (leviathanDay !== undefined && !isCount(leviathanDay))
  )
    invalid();
  return {
    amber,
    chests,
    arrival,
    bonus,
    opened,
    bonusOpened,
    sinceGuaranteed,
    ...(leviathanDay === undefined ? {} : { leviathanDay }),
  };
}

/** Les héros d'une sauvegarde ; avant la version 27, ceux d'une partie neuve. */
export function readHeroes(raw: Readonly<Record<string, unknown>>): { heroes: Heroes } {
  const version = raw.version;
  if (typeof version !== "number" || version < 27) return { heroes: newHeroes() };
  const value = raw.heroes;
  if (!isRecord(value)) return invalid();
  const { owned, amber } = readOwned(value.owned, version);
  const counts = readCounts(value, version);
  const [offense = null, defense = null] = HERO_SLOTS.map((slot) => readSlot(value[slot], owned));
  if (offense !== null && offense === defense) invalid();
  return {
    heroes: {
      ...counts,
      amber: counts.amber + amber,
      cells: readCells(value.cells),
      owned,
      offense,
      defense,
    },
  };
}
