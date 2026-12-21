/**
 * Ce que le moteur montre des héros (ADR 0135) : leur force et leur bonus, les coffres, l'ambre.
 * Rangé à part pour que `index.ts` reste sous sa taille (règle C-03).
 */
export {
  HERO_RESEARCH,
  afterDevour,
  devourGain,
  heroCellsNeeded,
  heroPercent,
  heroPower,
  heroSlotBonus,
  heroStrengthPercent,
  heroTravelHundredths,
  levelUpCost,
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
export { amberOf } from "./amber";
export { heroArmyPercent, heroSlotBonusIn } from "./stats";
export type { Heroes, OwnedHero } from "./types";
