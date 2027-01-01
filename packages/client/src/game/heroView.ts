import { heroCellsNeeded, slotAccepts } from "@o27/core";
import type { Heroes } from "@o27/core";
import {
  HEROES,
  HERO_IDS,
  HERO_NAME_KEYS,
  HERO_RARITIES,
  HERO_RARITY_KEYS,
  HERO_SLOTS,
} from "@o27/data";
import type { HeroId, HeroRarity, HeroSlot } from "@o27/data";
import { hasSummary } from "./capsuleSteps";
import { fillText, localeOf, pluralForm, translate } from "./text";
import type { Lang } from "./text";

export type HeroView = "chests" | "collection";

export function heroImage(hero: HeroId): string {
  return `/heros/${hero}.webp`;
}

export function heroMedalImage(hero: HeroId): string {
  return `/heros/medaillon/${hero}.webp`;
}

export const MOVING_HEROES: readonly HeroId[] = ["heros-ammonite", "heros-limule"];

export function heroMovingImage(heroes: Heroes, hero: HeroId): string | null {
  const leads = heroes.owned[hero] !== undefined && slotOf(heroes, hero) !== null;
  return leads && MOVING_HEROES.includes(hero) ? `/heros/anime/${hero}.webp` : null;
}

/** La capsule d'œufs, fermée ou ouverte : le coffre des héros. */
export function capsuleImage(open: boolean): string {
  return open ? "/heros/capsule-oeufs-ouverte.webp" : "/heros/capsule-oeufs.webp";
}

export function openingImages(heroes: readonly HeroId[]): string[] {
  const medals = hasSummary(heroes.length) ? heroes.map(heroMedalImage) : [];
  return [...new Set([capsuleImage(true), ...heroes.map(heroImage), ...medals])];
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
  const format = new Intl.NumberFormat(localeOf(lang), {
    maximumSignificantDigits: 3,
  });
  return fillText(translate(lang, "hero.chance"), { n: format.format(percent) });
}

export function starsLabel(lang: Lang, stars: number): string {
  return fillText(translate(lang, `hero.stars.${pluralForm(stars, lang)}`), {
    n: stars,
    max: HEROES.maxStars,
  });
}
