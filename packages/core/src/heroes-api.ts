/**
 * Ce que le moteur montre des héros (ADR 0135) : leur force et leur bonus, les coffres, l'ambre.
 * Rangé à part pour que `index.ts` reste sous sa taille (règle C-03).
 */
export {
  HERO_RESEARCH,
  heroCellsNeeded,
  heroPercent,
  heroPower,
  heroSlotBonus,
  heroStrengthPercent,
  heroTravelHundredths,
  newHeroes,
  slotAccepts,
} from "./heroes";
export {
  chestChances,
  chestsToGuaranteed,
  chestsToLegendary,
  earnHeroChests,
  nucleusHeroChests,
  openHeroChests,
  taskHeroChests,
} from "./hero-chests";
export type { ChestChance } from "./hero-chests";
export { amberOf } from "./experience";
export { levelUpCost } from "./hero-growth";
export { afterDevour, devourGain } from "./hero-devour";
export { heroArmyPercent, heroSlotBonusIn } from "./stats";
export type { Heroes, OwnedHero } from "./types";
