/**
 * Ce que montre l'onglet Héros (ADR 0139) : rien n'y est calculé, tout vient du moteur
 * (`heroSlotBonus`, `levelUpCost`, `chestChances`…) et des données ; ici, on range et on écrit.
 */
import { devourRefusal, heroCellsNeeded, slotAccepts } from "@o27/core";
import type { Heroes } from "@o27/core";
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
import { fillText, formatCount, localeOf, translate } from "./text";
import type { Lang } from "./text";

/** Les deux pages de l'onglet Héros (ADR 0139) : l'arrivée (équipe, coffres, quêtes), la collection. */
export type HeroView = "chests" | "collection";

/** La gravure d'un héros, demandée seulement quand l'onglet s'ouvre (règle F-15). */
export function heroImage(hero: HeroId): string {
  return `/heros/${hero}.webp`;
}

/**
 * La vignette d'un héros pour son médaillon (40 px, `.hero-medal` de Heroes.css ; l'image y tient
 * en 32 px), faite à sa largeur par `scripts/make-small-gravures.cjs` ; la grande gravure reste
 * pour sa planche.
 */
export function heroMedalImage(hero: HeroId): string {
  return `/heros/medaillon/${hero}.webp`;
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
  return fillText(translate(lang, key), {
    stat: translate(lang, STAT_NAME_KEYS[stat]),
    n: formatCount(Math.abs(percent), lang),
  });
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

/** Les héros trouvés, sauf celui-ci : ceux qu'il peut dévorer, selon la règle du moteur. */
export function preyFor(heroes: Heroes, eater: HeroId): HeroId[] {
  return HERO_IDS.filter((hero) => devourRefusal(heroes, eater, hero) === null);
}
