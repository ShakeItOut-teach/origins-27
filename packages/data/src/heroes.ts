/**
 * Les héros, leurs coffres et l'ambre (ADR 0135, décisions du propriétaire du 19/12/2026).
 * Quatorze êtres aquatiques de la préhistoire, du Commun au Mythique, gagnés dans des coffres
 * (jamais achetés). Le hasard n'est que dans les coffres ; le bonus d'un héros est connu et
 * entre dans la prévision des combats (ADR 0018).
 * Les chiffres marqués « à valider » dans l'ADR 0135 sont des propositions de maquette.
 * Tout changement se note dans docs/equilibrage/journal.md, avec la mesure avant et après.
 */
import { z } from "zod";
import { STAT_IDS } from "./ids";

/** Les raretés, de la plus courante à la plus rare. */
export const HERO_RARITIES = ["common", "uncommon", "rare", "epic", "legendary", "mythic"] as const;
export type HeroRarity = (typeof HERO_RARITIES)[number];

/**
 * Le rôle d'un héros : ce que sa force renforce. `mixed` va aux deux places ; `movement` aussi,
 * et sa force raccourcit les trajets au lieu de renforcer l'attaque ou la défense.
 */
export const HERO_ROLES = ["attack", "defense", "mixed", "movement"] as const;
export type HeroRole = (typeof HERO_ROLES)[number];

/** Les deux places : celui qui mène les attaques, celui qui garde la cellule. */
export const HERO_SLOTS = ["offense", "defense"] as const;
export type HeroSlot = (typeof HERO_SLOTS)[number];

/** Les quatorze héros ; les gravures portent le même nom. */
export const HERO_IDS = [
  "heros-ammonite",
  "heros-limule",
  "heros-bothriolepis",
  "heros-coelacanthe",
  "heros-tiktaalik",
  "heros-archelon",
  "heros-helicoprion",
  "heros-ichtyosaure",
  "heros-plesiosaure",
  "heros-dunkleosteus",
  "heros-basilosaurus",
  "heros-liopleurodon",
  "heros-mosasaure",
  "heros-megalodon",
] as const;
export type HeroId = (typeof HERO_IDS)[number];

const positiveInt = z.number().int().positive();
const nonNegativeInt = z.number().int().nonnegative();
const percent = z.number().int().min(0).max(100);

const HeroSchema = z.strictObject({
  rarity: z.enum(HERO_RARITIES),
  role: z.enum(HERO_ROLES),
  /** Le bonus propre à chaque héros, selon ses affinités : fixe, tant qu'il tient une place. */
  unique: z.strictObject({ stat: z.enum(STAT_IDS), percent: z.number().int().min(-50).max(50) }),
});

const RaritySchema = z.strictObject({
  /** La force du héros au niveau 1, sans étoile, en dixièmes de pour cent. */
  base: positiveInt,
  /** Ce qu'ajoute chaque niveau au-delà du premier, en dixièmes de pour cent. */
  perLevel: positiveInt,
  /** Ce qu'ajoute chaque étoile, en dixièmes de pour cent. */
  perStar: positiveInt,
  /** Les cellules d'un héros qu'il faut réunir pour l'obtenir (ou lui donner une étoile). */
  cells: positiveInt,
  /** Ambre pour passer du niveau n au niveau n + 1 : ce nombre fois n. */
  amberPerLevel: positiveInt,
  /** Ambre rendue par un doublon d'un héros qui a déjà toutes ses étoiles. */
  duplicateAmber: positiveInt,
  /** Chance qu'un coffre donne un héros entier de cette rareté, en millionièmes. */
  heroPpm: positiveInt,
  /** Part des coffres à cellules qui donnent des cellules de cette rareté, en %. */
  cellsPercent: percent,
  /** Part du héros garanti (tous les `guaranteedEvery` coffres) de cette rareté, en %. */
  guaranteedPercent: percent,
});

/** L'ambre d'un genre d'adversaire : une attaque gagnée, une attaque repoussée, les cellules tuées. */
const AmberFoeSchema = z.strictObject({
  raidWon: nonNegativeInt,
  defenseWon: nonNegativeInt,
  /** Une ambre par tant de cellules ennemies tuées, en attaque comme en défense. */
  killsPerAmber: positiveInt,
});

const HeroRulesShape = z.strictObject({
  heroes: z.strictObject(
    Object.fromEntries(HERO_IDS.map((id) => [id, HeroSchema])) as Record<HeroId, typeof HeroSchema>,
  ),
  rarities: z.strictObject(
    Object.fromEntries(HERO_RARITIES.map((id) => [id, RaritySchema])) as Record<
      HeroRarity,
      typeof RaritySchema
    >,
  ),
  maxLevel: positiveInt,
  maxStars: positiveInt,
  /** Les cellules d'un coffre qui ne donne pas de héros entier. */
  cellsPerChest: positiveInt,
  /** Un héros Peu commun ou mieux garanti, au plus tard à ce coffre-là. */
  guaranteedEvery: positiveInt,
  /**
   * Le garanti du Légendaire (ADR 0139, réponse du propriétaire du 19/12/2026 : « Le légendaire
   * et le mythique sont des héros que l'on peut obtenir grâce au farming intenses des objectifs
   * quotidiens et des coffres »). Le coffre ordinaire de ce numéro dans la saison (les coffres
   * d'arrivée ne comptent pas) donne un héros entier Légendaire, ou Mythique pour cette part.
   * Une seule fois par saison ; le hasard reste dans le coffre.
   */
  legendaryGuaranteed: z.strictObject({ chest: positiveInt, mythicPercent: percent }),
  /** Les coffres d'arrivée : un héros Commun garanti, jamais mieux. */
  arrivalChests: positiveInt,
  /**
   * Le palier du contenu (ADR 0077, point 5) : monter et dévorer un héros viennent avec les
   * troupes, puisque l'ambre se gagne au combat. Ouvrir et placer n'attendent rien.
   */
  growTier: nonNegativeInt,
  /** Le plus de coffres ouverts par un seul ordre. */
  openAtOnce: positiveInt,
  /** Part de la force du héros dévoré que garde celui qui le dévore, en %. */
  devourPercent: percent,
  /** Un héros de mouvement : part de sa force qui raccourcit les trajets, en %. */
  movementPercent: percent,
  /** Les tâches du jour : un coffre chacune, et un de plus quand toutes sont faites. */
  daily: z.strictObject({ perQuest: nonNegativeInt, allDone: nonNegativeInt }),
  /**
   * L'ambre gagnée au combat : un peu sur une proie, plus sur un organisme simulé, plus encore sur
   * une autre espèce humaine (« grossièrement plus sur les enemies PVP »).
   */
  amber: z.strictObject({
    huntWon: nonNegativeInt,
    simulated: AmberFoeSchema,
    human: AmberFoeSchema,
  }),
});

type HeroRules = z.input<typeof HeroRulesShape>;

/** L'adversaire le plus payant : plus d'ambre par victoire, une ambre pour moins de cellules tuées. */
function humanPaysMore(rules: HeroRules): boolean {
  const { simulated, human } = rules.amber;
  return (
    human.raidWon > simulated.raidWon &&
    human.defenseWon > simulated.defenseWon &&
    human.killsPerAmber < simulated.killsPerAmber
  );
}

export const HeroRulesSchema = HeroRulesShape.refine(
  (rules) => sums(rules, "cellsPercent") === 100,
  "parts des cellules",
)
  .refine((rules) => sums(rules, "guaranteedPercent") === 100, "parts du héros garanti")
  .refine((rules) => rules.rarities.common.guaranteedPercent === 0, "garanti : Peu commun au moins")
  .refine(
    (rules) => rules.legendaryGuaranteed.chest > rules.guaranteedEvery,
    "le Légendaire garanti vient après le premier garanti",
  )
  .refine(
    (rules) => rules.legendaryGuaranteed.mythicPercent * 2 < 100,
    "le Mythique garanti reste plus rare que le Légendaire",
  )
  .refine((rules) => everyRarityHasHero(rules), "chaque rareté a ses héros")
  .refine((rules) => climbs(rules), "chaque rareté est plus forte et plus rare que la précédente")
  .refine((rules) => rules.amber.simulated.raidWon > rules.amber.huntWon, "plus sur un ennemi")
  .refine((rules) => humanPaysMore(rules), "plus d'ambre contre une espèce humaine");

function sums(rules: HeroRules, key: "cellsPercent" | "guaranteedPercent"): number {
  return HERO_RARITIES.reduce((sum, rarity) => sum + rules.rarities[rarity][key], 0);
}

function everyRarityHasHero(rules: HeroRules): boolean {
  return HERO_RARITIES.every((rarity) => HERO_IDS.some((id) => rules.heroes[id].rarity === rarity));
}

function climbs(rules: HeroRules): boolean {
  return HERO_RARITIES.every((rarity, index) => {
    const previous = HERO_RARITIES[index - 1];
    if (previous === undefined) return true;
    const one = rules.rarities[previous];
    const other = rules.rarities[rarity];
    return other.base > one.base && other.cells > one.cells && other.heroPpm <= one.heroPpm;
  });
}

export const HEROES = HeroRulesSchema.parse({
  heroes: {
    "heros-ammonite": {
      rarity: "common",
      role: "defense",
      unique: { stat: "storage", percent: 5 },
    },
    "heros-limule": { rarity: "common", role: "attack", unique: { stat: "losses", percent: -5 } },
    "heros-bothriolepis": {
      rarity: "common",
      role: "defense",
      unique: { stat: "upkeep", percent: -5 },
    },
    "heros-coelacanthe": {
      rarity: "uncommon",
      role: "mixed",
      unique: { stat: "losses", percent: -8 },
    },
    "heros-tiktaalik": {
      rarity: "uncommon",
      role: "mixed",
      unique: { stat: "travelTime", percent: -8 },
    },
    "heros-archelon": {
      rarity: "uncommon",
      role: "defense",
      unique: { stat: "storage", percent: 8 },
    },
    "heros-helicoprion": {
      rarity: "rare",
      role: "attack",
      unique: { stat: "huntProteins", percent: 10 },
    },
    "heros-ichtyosaure": {
      rarity: "rare",
      role: "movement",
      unique: { stat: "gather", percent: 10 },
    },
    "heros-plesiosaure": { rarity: "rare", role: "attack", unique: { stat: "carry", percent: 10 } },
    "heros-dunkleosteus": {
      rarity: "epic",
      role: "attack",
      unique: { stat: "losses", percent: -10 },
    },
    "heros-basilosaurus": {
      rarity: "epic",
      role: "movement",
      unique: { stat: "huntProteins", percent: 15 },
    },
    "heros-liopleurodon": {
      rarity: "legendary",
      role: "attack",
      unique: { stat: "carry", percent: 15 },
    },
    "heros-mosasaure": {
      rarity: "legendary",
      role: "attack",
      unique: { stat: "losses", percent: -15 },
    },
    "heros-megalodon": { rarity: "mythic", role: "attack", unique: { stat: "carry", percent: 25 } },
  },
  rarities: {
    common: {
      base: 50,
      perLevel: 6,
      perStar: 20,
      cells: 10,
      amberPerLevel: 10,
      duplicateAmber: 20,
      heroPpm: 10000,
      cellsPercent: 34,
      guaranteedPercent: 0,
    },
    uncommon: {
      base: 80,
      perLevel: 8,
      perStar: 30,
      cells: 20,
      amberPerLevel: 15,
      duplicateAmber: 40,
      heroPpm: 1000,
      cellsPercent: 25,
      guaranteedPercent: 70,
    },
    rare: {
      base: 120,
      perLevel: 10,
      perStar: 40,
      cells: 40,
      amberPerLevel: 20,
      duplicateAmber: 80,
      heroPpm: 1000,
      cellsPercent: 18,
      guaranteedPercent: 25,
    },
    epic: {
      base: 160,
      perLevel: 12,
      perStar: 50,
      cells: 70,
      amberPerLevel: 30,
      duplicateAmber: 150,
      heroPpm: 1000,
      cellsPercent: 11,
      guaranteedPercent: 5,
    },
    legendary: {
      base: 220,
      perLevel: 14,
      perStar: 60,
      cells: 100,
      amberPerLevel: 40,
      duplicateAmber: 300,
      heroPpm: 100,
      cellsPercent: 7,
      guaranteedPercent: 0,
    },
    mythic: {
      base: 300,
      perLevel: 18,
      perStar: 80,
      cells: 500,
      amberPerLevel: 60,
      duplicateAmber: 600,
      heroPpm: 20,
      cellsPercent: 5,
      guaranteedPercent: 0,
    },
  },
  maxLevel: 30,
  maxStars: 5,
  cellsPerChest: 3,
  guaranteedEvery: 100,
  // Six coffres par jour quand toutes les tâches sont faites : le soir du jour 23 (6 × 23).
  legendaryGuaranteed: { chest: 138, mythicPercent: 20 },
  arrivalChests: 10,
  growTier: 4,
  openAtOnce: 10,
  devourPercent: 25,
  movementPercent: 50,
  daily: { perQuest: 1, allDone: 1 },
  amber: {
    huntWon: 5,
    simulated: { raidWon: 15, defenseWon: 10, killsPerAmber: 5 },
    human: { raidWon: 30, defenseWon: 20, killsPerAmber: 2 },
  },
} satisfies HeroRules);
