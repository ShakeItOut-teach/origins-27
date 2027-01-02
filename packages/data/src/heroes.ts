/**
 * Les héros, leurs coffres et l'ambre (ADR 0135, décisions du propriétaire du 19/12/2026).
 * Quatorze êtres aquatiques de la préhistoire, du Commun au Mythique, gagnés dans des coffres
 * (jamais achetés). Le hasard n'est que dans les coffres ; le bonus d'un héros est connu et
 * entre dans la prévision des combats (ADR 0018).
 * Les chiffres marqués « à valider » dans l'ADR 0135 sont des propositions de maquette.
 * Tout changement se note dans docs/equilibrage/journal.md, avec la mesure avant et après.
 */
import { z } from "zod/mini";
import {
  HERO_POWERS,
  POWERS,
  PowersSchema,
  powersForTheRarest,
  powersGrowUnderTheirCap,
  rarerPowersAreStronger,
} from "./hero-powers";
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

/** Les rangs d'un coffre de héros, du courant à l'exceptionnel (ADR 0139). */
export const CHEST_RANKS = ["standard", "rare", "precious", "exceptional"] as const;
export type ChestRank = (typeof CHEST_RANKS)[number];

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

const positiveInt = z.int().check(z.positive());
const nonNegativeInt = z.int().check(z.nonnegative());
const percent = z.int().check(z.gte(0), z.lte(100));
const positivePercent = percent.check(z.gte(1));

const HeroSchema = z.strictObject({
  rarity: z.enum(HERO_RARITIES),
  role: z.enum(HERO_ROLES),
  /** Le bonus propre à chaque héros, selon ses affinités : fixe, tant qu'il tient une place. */
  unique: z.nullable(
    z.strictObject({ stat: z.enum(STAT_IDS), percent: z.int().check(z.gte(-50), z.lte(50)) }),
  ),
  power: z.nullable(z.enum(HERO_POWERS)),
});

const RaritySchema = z.strictObject({
  /** La force du héros au niveau 1, sans étoile, en dixièmes de pour cent. */
  base: positiveInt,
  /** Ce qu'ajoute chaque niveau au-delà du premier, en dixièmes de pour cent. */
  perLevel: positiveInt,
  /** Les cellules d'un héros qu'il faut réunir pour l'obtenir (ou lui donner une étoile). */
  cells: positiveInt,
  amberPerStar: positiveInt,
  /** Chance qu'un coffre donne un héros entier de cette rareté, en millionièmes. */
  heroPpm: positiveInt,
  /** Part des coffres à cellules qui donnent des cellules de cette rareté, en %. */
  cellsPercent: percent,
  /** Part du héros garanti (tous les `guaranteedEvery` coffres) de cette rareté, en %. */
  guaranteedPercent: percent,
});

/** Un rang de coffre : sa chance, ses cellules (« essences ») et ses accélérateurs. */
const ChestRankSchema = z.strictObject({
  /** Part des coffres ordinaires de ce rang, en %. */
  percent,
  /** Les cellules d'un héros que donne un coffre de ce rang, s'il ne donne pas un héros entier. */
  essences: positiveInt,
  /** Les accélérateurs (une heure chacun, `BALANCE.boost`) que donne un coffre de ce rang. */
  boosts: positiveInt,
  amber: positiveInt,
});

const ExperienceSchema = z.strictObject({
  firstLevel: positiveInt,
  perLevel: positiveInt,
  timesPve: positiveInt,
  timesLeviathan: positiveInt,
  timesHuman: positiveInt,
  forceTimes: positiveInt,
  evenForcePercent: positivePercent,
  maxOwnForcePercent: positivePercent,
  perAmber: positiveInt,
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
  powers: PowersSchema,
  maxPowerPercent: z.int().check(z.gte(1), z.lte(25)),
  maxLevel: positiveInt,
  maxStars: positiveInt,
  starPercent: positiveInt,
  experience: ExperienceSchema,
  /**
   * Les rangs d'un coffre, tirés à son ouverture (ADR 0139, décisions du propriétaire du
   * 19/12/2026) : de 3 cellules et 1 accélérateur pour un coffre courant à 10 et 10 pour un
   * coffre exceptionnel. Un coffre d'arrivée est toujours courant.
   */
  chestRanks: z.strictObject(
    Object.fromEntries(CHEST_RANKS.map((id) => [id, ChestRankSchema])) as Record<
      ChestRank,
      typeof ChestRankSchema
    >,
  ),
  /**
   * Les parts des rangs du coffre de plus des tâches du jour, quand toutes sont faites, en %
   * (propriétaire, 19/12/2026 : « Si je veux que ça soit une meilleure récompense de finir ses
   * coffres quotidiens »). Plus généreuses que celles d'un coffre ordinaire.
   */
  bonusRankPercent: z.strictObject(
    Object.fromEntries(CHEST_RANKS.map((id) => [id, percent])) as Record<ChestRank, typeof percent>,
  ),
  /** Les coffres gagnés à chaque niveau du Noyau (« exemple 10 quand on monte de niveau »). */
  nucleusChests: nonNegativeInt,
  guaranteedEvery: positiveInt,
  /**
   * Le garanti du Légendaire (ADR 0139, réponse du propriétaire du 19/12/2026 : « Le légendaire
   * et le mythique sont des héros que l'on peut obtenir grâce au farming intenses des objectifs
   * quotidiens et des coffres » ; puis « légendaire assuré au 50 ème » et « Tous les 50 »).
   * Chaque coffre ordinaire dont le numéro dans la saison est un multiple de `every` (les coffres
   * d'arrivée ne comptent pas) donne un héros entier Légendaire, ou Mythique pour cette part.
   * Le hasard reste dans le coffre.
   */
  legendaryGuaranteed: z.strictObject({ every: positiveInt, mythicPercent: percent }),
  /** Les coffres d'arrivée : un héros Commun garanti, jamais mieux. */
  arrivalChests: positiveInt,
  growTier: nonNegativeInt,
  /** Le plus de coffres ouverts par un seul ordre. */
  openAtOnce: positiveInt,
  devourLevelDivisor: positiveInt,
  /** Un héros de mouvement : part de sa force qui raccourcit les trajets, en %. */
  movementPercent: positiveInt.check(z.lte(200)),
  /**
   * Le plancher de la part des héros sur les trajets, en % : elle s'applique après le plancher des
   * durées (propriétaire, 21/12/2026 : « Ok pour 550 sucres et Courant porteur au-delà de la
   * limite », ADR 0145), et ne retire jamais plus que ce pourcentage de ce qui reste. Un trajet
   * n'est jamais instantané.
   */
  movementFloorPercent: z.int().check(z.gte(-99), z.lte(-1)),
  /**
   * La plus grande part des héros en place dans la force de l'armée, en attaque comme en défense,
   * en % (propriétaire, 19/12/2026 : « le héros ne dépasse pas les 25% de la puissance de notre
   * armée sans l'APEX »). Les recherches qui renforcent les héros n'y changent rien.
   */
  maxArmySharePercent: z.int().check(z.gte(1), z.lte(99)),
  /** Les tâches du jour : un coffre chacune, et un de plus quand toutes sont faites. */
  daily: z.strictObject({ perQuest: nonNegativeInt, allDone: nonNegativeInt }),
});

type HeroRules = z.input<typeof HeroRulesShape>;

function humanTeachesMore(rules: HeroRules): boolean {
  const { timesPve, timesLeviathan, timesHuman } = rules.experience;
  return timesPve < timesLeviathan && timesLeviathan < timesHuman;
}

export const HeroRulesSchema = HeroRulesShape.check(
  z.refine((rules) => powersForTheRarest(rules), "un pouvoir aux Légendaires et Mythiques seuls"),
  z.refine((rules) => powersGrowUnderTheirCap(rules), "un pouvoir grandit sous le plafond"),
  z.refine(
    (rules) => rarerPowersAreStronger(rules),
    "un Mythique fait plus de choses, et plus fort",
  ),
  z.refine((rules) => sums(rules, "cellsPercent") === 100, "parts des cellules"),
  z.refine((rules) => sums(rules, "guaranteedPercent") === 100, "parts du héros garanti"),
  z.refine(
    (rules) => rules.rarities.common.guaranteedPercent === 0,
    "garanti : Peu commun au moins",
  ),
  z.refine(
    (rules) => legendaryClosesCycle(rules),
    "le Légendaire tombe sur un multiple du garanti",
  ),
  z.refine((rules) => ranksClimb(rules), "chaque rang de coffre est plus rare et plus riche"),
  z.refine((rules) => bonusIsBetter(rules), "le coffre de plus des tâches est plus généreux"),
  z.refine(
    (rules) => rules.legendaryGuaranteed.mythicPercent * 2 < 100,
    "le Mythique garanti reste plus rare que le Légendaire",
  ),
  z.refine((rules) => everyRarityHasHero(rules), "chaque rareté a ses héros"),
  z.refine((rules) => climbs(rules), "chaque rareté est plus forte et plus rare que la précédente"),
  z.refine((rules) => humanTeachesMore(rules), "plus d'expérience contre une espèce humaine"),
  z.refine(
    (rules) => rules.devourLevelDivisor < rules.maxLevel,
    "un héros au plus haut niveau nourrit toujours",
  ),
);

function legendaryClosesCycle(rules: HeroRules): boolean {
  const { guaranteedEvery, legendaryGuaranteed } = rules;
  return (
    legendaryGuaranteed.every > guaranteedEvery && legendaryGuaranteed.every % guaranteedEvery === 0
  );
}

function sums(rules: HeroRules, key: "cellsPercent" | "guaranteedPercent"): number {
  return HERO_RARITIES.reduce((sum, rarity) => sum + rules.rarities[rarity][key], 0);
}

/** Les parts des rangs font 100 ; chaque rang est plus rare et donne plus que le précédent. */
function ranksClimb(rules: HeroRules): boolean {
  const ranks = CHEST_RANKS.map((rank) => rules.chestRanks[rank]);
  const total = ranks.reduce((sum, rank) => sum + rank.percent, 0);
  return (
    total === 100 &&
    ranks.every((rank, index) => {
      const previous = ranks[index - 1];
      if (previous === undefined) return true;
      return (
        rank.percent < previous.percent &&
        rank.essences > previous.essences &&
        rank.boosts > previous.boosts &&
        rank.amber > previous.amber
      );
    })
  );
}

/**
 * Les parts du coffre de plus font 100, et il donne au moins aussi souvent que l'ordinaire chaque
 * rang ou mieux ; strictement moins souvent un coffre courant.
 */
function bonusIsBetter(rules: HeroRules): boolean {
  const bonus = CHEST_RANKS.map((rank) => rules.bonusRankPercent[rank]);
  const usual = CHEST_RANKS.map((rank) => rules.chestRanks[rank].percent);
  const atLeast = (parts: readonly number[], from: number) =>
    parts.slice(from).reduce((sum, part) => sum + part, 0);
  return (
    atLeast(bonus, 0) === 100 &&
    rules.bonusRankPercent.standard < rules.chestRanks.standard.percent &&
    CHEST_RANKS.every((_, index) => atLeast(bonus, index) >= atLeast(usual, index))
  );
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
    return (
      other.base > one.base &&
      other.perLevel >= one.perLevel &&
      other.cells > one.cells &&
      other.amberPerStar > one.amberPerStar &&
      other.heroPpm <= one.heroPpm
    );
  });
}

export const HEROES = HeroRulesSchema.parse({
  heroes: {
    "heros-ammonite": {
      rarity: "common",
      role: "defense",
      unique: { stat: "storage", percent: 5 },
      power: null,
    },
    "heros-limule": {
      rarity: "common",
      role: "attack",
      unique: { stat: "losses", percent: -5 },
      power: null,
    },
    "heros-bothriolepis": {
      rarity: "common",
      role: "defense",
      unique: { stat: "upkeep", percent: -5 },
      power: null,
    },
    "heros-coelacanthe": {
      rarity: "uncommon",
      role: "mixed",
      unique: { stat: "losses", percent: -8 },
      power: null,
    },
    "heros-tiktaalik": {
      rarity: "uncommon",
      role: "mixed",
      unique: { stat: "travelTime", percent: -8 },
      power: null,
    },
    "heros-archelon": {
      rarity: "uncommon",
      role: "defense",
      unique: { stat: "storage", percent: 8 },
      power: null,
    },
    "heros-helicoprion": {
      rarity: "rare",
      role: "attack",
      unique: { stat: "huntProteins", percent: 10 },
      power: null,
    },
    "heros-ichtyosaure": {
      rarity: "rare",
      role: "movement",
      unique: { stat: "gather", percent: 10 },
      power: null,
    },
    "heros-plesiosaure": {
      rarity: "rare",
      role: "attack",
      unique: { stat: "carry", percent: 10 },
      power: null,
    },
    "heros-dunkleosteus": {
      rarity: "epic",
      role: "attack",
      unique: { stat: "losses", percent: -10 },
      power: null,
    },
    "heros-basilosaurus": {
      rarity: "epic",
      role: "movement",
      unique: { stat: "huntProteins", percent: 15 },
      power: null,
    },
    "heros-liopleurodon": {
      rarity: "legendary",
      role: "attack",
      unique: null,
      power: "critical",
    },
    "heros-mosasaure": {
      rarity: "legendary",
      role: "attack",
      unique: null,
      power: "dodge",
    },
    "heros-megalodon": { rarity: "mythic", role: "attack", unique: null, power: "jaws" },
  },
  rarities: {
    common: {
      base: 10,
      perLevel: 1,
      cells: 10,
      amberPerStar: 20,
      heroPpm: 10000,
      cellsPercent: 34,
      guaranteedPercent: 0,
    },
    uncommon: {
      base: 11,
      perLevel: 1,
      cells: 20,
      amberPerStar: 30,
      heroPpm: 1000,
      cellsPercent: 25,
      guaranteedPercent: 70,
    },
    rare: {
      base: 12,
      perLevel: 2,
      cells: 40,
      amberPerStar: 40,
      heroPpm: 1000,
      cellsPercent: 18,
      guaranteedPercent: 25,
    },
    epic: {
      base: 13,
      perLevel: 2,
      cells: 70,
      amberPerStar: 60,
      heroPpm: 1000,
      cellsPercent: 11,
      guaranteedPercent: 5,
    },
    legendary: {
      base: 16,
      perLevel: 5,
      cells: 100,
      amberPerStar: 100,
      heroPpm: 100,
      cellsPercent: 7,
      guaranteedPercent: 0,
    },
    mythic: {
      base: 22,
      perLevel: 7,
      cells: 500,
      amberPerStar: 150,
      heroPpm: 20,
      cellsPercent: 5,
      guaranteedPercent: 0,
    },
  },
  powers: POWERS,
  maxPowerPercent: 25,
  maxLevel: 30,
  maxStars: 5,
  starPercent: 30,
  experience: {
    firstLevel: 4000,
    perLevel: 440,
    timesPve: 1,
    timesLeviathan: 2,
    timesHuman: 10,
    forceTimes: 100,
    evenForcePercent: 50,
    maxOwnForcePercent: 30,
    perAmber: 200,
  },
  // 3 à 10 cellules et 1 à 10 accélérateurs : les bornes du propriétaire ; les chances, Claude.
  chestRanks: {
    standard: { percent: 70, essences: 3, boosts: 1, amber: 2 },
    rare: { percent: 20, essences: 5, boosts: 3, amber: 4 },
    precious: { percent: 8, essences: 7, boosts: 6, amber: 8 },
    exceptional: { percent: 2, essences: 10, boosts: 10, amber: 15 },
  },
  // Jamais courant, un exceptionnel sur huit environ : proposé par Claude, validé par le
  // propriétaire le 19/12/2026 (« Les chances du coffre bonus me vont », ADR 0139).
  bonusRankPercent: { standard: 0, rare: 55, precious: 33, exceptional: 12 },
  nucleusChests: 10,
  guaranteedEvery: 25,
  legendaryGuaranteed: { every: 50, mythicPercent: 20 },
  arrivalChests: 10,
  growTier: 4,
  openAtOnce: 10,
  devourLevelDivisor: 3,
  movementPercent: 175,
  // Proposé par l'agent equilibrage, validé par le propriétaire le 21/12/2026 (ADR 0145) : sous le
  // −85 % d'un Ichtyosaure monté au plus haut avec Courant porteur 20 : chaque niveau compte.
  movementFloorPercent: -90,
  maxArmySharePercent: 25,
  daily: { perQuest: 1, allDone: 1 },
} satisfies HeroRules);
