/**
 * Ce que montre l'onglet Héros (ADR 0139) : rien n'y est calculé, tout vient du moteur
 * (`heroSlotBonus`, `levelUpCost`, `chestChances`…) et des données ; ici, on range et on écrit.
 */
import { heroCellsNeeded, heroSlotBonus, heroSlotBonusIn, slotAccepts } from "@o27/core";
import type { Heroes, OwnedHero, PlayerState } from "@o27/core";
import {
  HEROES,
  HERO_IDS,
  HERO_NAME_KEYS,
  HERO_RARITIES,
  HERO_RARITY_KEYS,
  HERO_SLOTS,
  STAT_NAME_KEYS,
} from "@o27/data";
import type { HeroId, HeroRarity, HeroSlot, StatId } from "@o27/data";
import { formatCount, translate } from "./text";
import type { Lang } from "./text";

/** Les trois vues de l'onglet Héros (ADR 0139). */
export type HeroView = "team" | "chests" | "collection";

/** La gravure d'un héros, demandée seulement quand l'onglet s'ouvre (règle F-15). */
export function heroImage(hero: HeroId): string {
  return `/heros/${hero}.webp`;
}

/** La capsule d'œufs, fermée ou ouverte : le coffre des héros. */
export function capsuleImage(open: boolean): string {
  return open ? "/heros/capsule-oeufs-ouverte.webp" : "/heros/capsule-oeufs.webp";
}

export function heroName(lang: Lang, hero: HeroId): string {
  return translate(lang, HERO_NAME_KEYS[hero]);
}

export function rarityOf(hero: HeroId): HeroRarity {
  return HEROES.heroes[hero].rarity;
}

export function rarityName(lang: Lang, rarity: HeroRarity): string {
  return translate(lang, HERO_RARITY_KEYS[rarity]);
}

/** Un bonus en mots : « Attaque +12 % », « Pertes au combat −5 % ». */
export function bonusText(lang: Lang, stat: StatId, percent: number): string {
  const key = percent < 0 ? "hero.bonusDown" : "hero.bonusUp";
  return translate(lang, key)
    .replace("{stat}", translate(lang, STAT_NAME_KEYS[stat]))
    .replace("{n}", formatCount(Math.abs(percent), lang));
}

/** Ce que ce héros donnerait à cette place ; `null` si la place ne le prend pas. */
export function slotBonusText(
  lang: Lang,
  hero: HeroId,
  owned: OwnedHero,
  slot: HeroSlot,
): string | null {
  if (!slotFits(hero, slot)) return null;
  const bonus = heroSlotBonus(hero, owned, slot);
  return bonusText(lang, bonus.stat, bonus.percent);
}

/**
 * Ce que le héros en place donne vraiment : sa force renforcée par la recherche de sa place, puis
 * plafonnée par la part des héros dans l'armée. Le moteur le calcule (`heroSlotBonusIn`) ;
 * `null` si la place est vide.
 */
export function placeBonusText(lang: Lang, state: PlayerState, slot: HeroSlot): string | null {
  const bonus = heroSlotBonusIn(state, slot);
  return bonus === null ? null : bonusText(lang, bonus.stat, bonus.counted);
}

/** Le bonus propre du héros, tant qu'il tient une place. */
export function uniqueText(lang: Lang, hero: HeroId): string {
  const unique = HEROES.heroes[hero].unique;
  return bonusText(lang, unique.stat, unique.percent);
}

/** La place accepte-t-elle ce héros ? La règle du moteur (`slotAccepts`). */
export function slotFits(hero: HeroId, slot: HeroSlot): boolean {
  return slotAccepts(HEROES.heroes[hero].role, slot);
}

/** Un héros trouvé va-t-il à cette place ? Sinon, la place libre mène aux coffres. */
export function hasHeroFor(heroes: Heroes, slot: HeroSlot): boolean {
  return HERO_IDS.some((hero) => heroes.owned[hero] !== undefined && slotFits(hero, slot));
}

/** La place que tient ce héros, s'il en tient une. */
export function slotOf(heroes: Heroes, hero: HeroId): HeroSlot | null {
  return HERO_SLOTS.find((slot) => heroes[slot] === hero) ?? null;
}

/** Une rareté de la collection : ses héros, et combien sont trouvés. */
export interface RarityShelf {
  readonly rarity: HeroRarity;
  readonly heroes: readonly HeroId[];
  readonly found: number;
}

/** La collection, du Mythique au Commun (« de Mythique à Commun »). */
export function collectionShelves(heroes: Heroes): RarityShelf[] {
  return [...HERO_RARITIES].reverse().map((rarity) => {
    const list = HERO_IDS.filter((hero) => rarityOf(hero) === rarity);
    return {
      rarity,
      heroes: list,
      found: list.filter((hero) => heroes.owned[hero] !== undefined).length,
    };
  });
}

/** Combien de héros sont trouvés, sur combien. */
export function collectionCount(heroes: Heroes): { readonly found: number; readonly all: number } {
  const found = HERO_IDS.filter((hero) => heroes.owned[hero] !== undefined).length;
  return { found, all: HERO_IDS.length };
}

/** Les cellules réunies vers ce héros, et combien il en faut. */
export function cellsProgress(
  heroes: Heroes,
  hero: HeroId,
): { readonly n: number; readonly of: number } {
  return { n: heroes.cells[hero], of: heroCellsNeeded(hero) };
}

/** Une chance en millionièmes, écrite en pour cent : « 0,002 », « 1 », « 33,6 ». */
export function chancePercent(lang: Lang, ppm: number): string {
  const percent = ppm / 10_000;
  const format = new Intl.NumberFormat(lang === "fr" ? "fr-FR" : "en-GB", {
    maximumSignificantDigits: 3,
  });
  return translate(lang, "hero.chance").replace("{n}", format.format(percent));
}

/** Les héros trouvés, sauf celui-ci : ceux qu'il peut dévorer. */
export function preyFor(heroes: Heroes, eater: HeroId): HeroId[] {
  return HERO_IDS.filter((hero) => hero !== eater && heroes.owned[hero] !== undefined);
}
