/**
 * Équilibrage des paliers 0 à 5.
 * Tout changement se note dans docs/equilibrage/journal.md, avec la mesure avant et après.
 */
import { BalanceSchema } from "./schema";
import type { Balance } from "./schema";
import { CRISIS, EVENTS } from "./events";
import { OCEAN } from "./ocean";
import { RIVALS } from "./rivals";
import { TROOPS } from "./troops";
import { PATHS } from "./paths";

export const BALANCE: Balance = BalanceSchema.parse({
  tap: { yieldMilli: 100, minIntervalMs: 100, burst: 30 },
  baseStorage: { sugar: 80, bricks: 100, proteins: 100 },
  modifierFloorPercent: -75,
  upgrade: { costGrowthPercent: 160, timeGrowthPercent: 150 },
  organelles: {
    mitochondrion: {
      tier: 1,
      buildCost: { sugar: 1, bricks: 0 },
      // Le début est rapide : les trois premiers organites mènent à la goutte (palier 3).
      buildSeconds: 3,
      upgradeBricks: 20,
      maxLevel: 5,
      effect: { kind: "production", resource: "sugar", milliPerSecondPerLevel: 500 },
    },
    vacuole: {
      tier: 1,
      buildCost: { sugar: 30, bricks: 0 },
      buildSeconds: 23,
      upgradeBricks: 30,
      maxLevel: 5,
      // Au niveau 5, la réserve doit contenir le prix du plus cher des organites (Noyau 5 :
      // 2 457 briques). Elle est grande pour qu'un joueur peu présent garde de quoi bâtir.
      effect: { kind: "storage", addPerLevel: 520 },
    },
    cilia: {
      tier: 1,
      buildCost: { sugar: 35, bricks: 0 },
      buildSeconds: 30,
      upgradeBricks: 40,
      maxLevel: 5,
      effect: { kind: "bonus", stat: "travelTime", percentPerLevel: -4 },
    },
    ribosome: {
      tier: 2,
      buildCost: { sugar: 120, bricks: 0 },
      buildSeconds: 60,
      upgradeBricks: 40,
      maxLevel: 5,
      effect: { kind: "production", resource: "bricks", milliPerSecondPerLevel: 200 },
    },
    nursery: {
      tier: 4,
      buildCost: { sugar: 150, bricks: 40 },
      buildSeconds: 90,
      upgradeBricks: 320,
      maxLevel: 5,
      effect: { kind: "trainingSpeed", percentPerLevel: 25 },
    },
    wall: {
      tier: 5,
      buildCost: { sugar: 180, bricks: 320 },
      buildSeconds: 120,
      upgradeBricks: 400,
      maxLevel: 5,
      effect: { kind: "defense", perLevel: 4 },
    },
    golgi: {
      tier: 6,
      buildCost: { sugar: 180, bricks: 400 },
      buildSeconds: 150,
      upgradeBricks: 480,
      maxLevel: 5,
      effect: { kind: "bonus", stat: "gather", percentPerLevel: 10 },
    },
    nucleus: {
      tier: 0,
      buildCost: { sugar: 200, bricks: 480 },
      buildSeconds: 180,
      upgradeBricks: 600,
      maxLevel: 5,
      effect: { kind: "research", percentPerLevel: 20 },
    },
    lysosome: {
      tier: 7,
      buildCost: { sugar: 160, bricks: 480 },
      buildSeconds: 150,
      upgradeBricks: 480,
      maxLevel: 5,
      effect: { kind: "bonus", stat: "huntProteins", percentPerLevel: 10 },
    },
    receptor: {
      tier: 5,
      buildCost: { sugar: 90, bricks: 160 },
      buildSeconds: 90,
      upgradeBricks: 240,
      maxLevel: 5,
      effect: { kind: "spy", spiesPerLevel: 2 },
    },
  },
  mutations: {
    swiftCilia: { stat: "gather", percent: 15, trait: "longCilia", family: "mobility", tier: 2 },
    thickWall: { stat: "storage", percent: 25, trait: "thickWall", family: "resilience", tier: 2 },
    fastMetabolism: {
      stat: "sugarProduction",
      percent: 20,
      trait: "glow",
      family: "metabolism",
      tier: 2,
    },
    digestivePouch: {
      stat: "bricksProduction",
      percent: 25,
      trait: "pouch",
      family: "metabolism",
      tier: 2,
    },
    quickDivision: { stat: "buildTime", percent: -20, trait: "buds", family: "mobility", tier: 2 },
    thrift: { stat: "buildCost", percent: -10, trait: "spots", family: "metabolism", tier: 2 },
    armorPlates: { stat: "defense", percent: 25, trait: "plates", family: "resilience", tier: 8 },
    dormancy: { stat: "upkeep", percent: -15, trait: "cyst", family: "resilience", tier: 8 },
    flagellum: { stat: "travelTime", percent: -20, trait: "whip", family: "mobility", tier: 8 },
    voracity: { stat: "huntProteins", percent: 25, trait: "mouth", family: "predation", tier: 8 },
    harpoon: { stat: "carry", percent: 30, trait: "darts", family: "predation", tier: 8 },
    swarming: { stat: "trainTime", percent: -25, trait: "swarm", family: "predation", tier: 8 },
  },
  mutationOffer: { tier: 2, choices: 3 },
  research: {
    tier: 7,
    // Les niveaux 6 à 10 sont les apprentissages poussés : il faut un Noyau du même niveau.
    maxLevel: 10,
    costGrowthPercent: 150,
    timeGrowthPercent: 180,
  },
  evolutions: {
    venom: {
      branch: "combat",
      stat: "attack",
      percentPerLevel: 4,
      cost: { sugar: 150, bricks: 320, proteins: 25 },
      seconds: 600,
    },
    frenzy: {
      branch: "combat",
      stat: "trainTime",
      percentPerLevel: -5,
      cost: { sugar: 150, bricks: 320, proteins: 25 },
      seconds: 600,
    },
    plunder: {
      branch: "combat",
      stat: "carry",
      percentPerLevel: 8,
      cost: { sugar: 150, bricks: 320, proteins: 25 },
      seconds: 600,
    },
    pursuit: {
      branch: "combat",
      stat: "travelTime",
      percentPerLevel: -4,
      cost: { sugar: 150, bricks: 320, proteins: 25 },
      seconds: 600,
    },
    shell: {
      branch: "defense",
      stat: "defense",
      percentPerLevel: 6,
      cost: { sugar: 120, bricks: 480, proteins: 15 },
      seconds: 600,
    },
    frugal: {
      branch: "defense",
      stat: "upkeep",
      percentPerLevel: -2,
      cost: { sugar: 120, bricks: 480, proteins: 15 },
      seconds: 600,
    },
    reserve: {
      branch: "defense",
      stat: "storage",
      percentPerLevel: 10,
      cost: { sugar: 120, bricks: 480, proteins: 15 },
      seconds: 600,
    },
    repair: {
      branch: "defense",
      stat: "buildTime",
      percentPerLevel: -5,
      cost: { sugar: 120, bricks: 480, proteins: 15 },
      seconds: 600,
    },
    enzymes: {
      branch: "harvest",
      stat: "sugarProduction",
      percentPerLevel: 5,
      cost: { sugar: 140, bricks: 400, proteins: 15 },
      seconds: 600,
    },
    synthesis: {
      branch: "harvest",
      stat: "bricksProduction",
      percentPerLevel: 5,
      cost: { sugar: 140, bricks: 400, proteins: 15 },
      seconds: 600,
    },
    foraging: {
      branch: "harvest",
      stat: "gather",
      percentPerLevel: 8,
      cost: { sugar: 140, bricks: 400, proteins: 15 },
      seconds: 600,
    },
    digestion: {
      branch: "harvest",
      stat: "huntProteins",
      percentPerLevel: 6,
      cost: { sugar: 140, bricks: 400, proteins: 15 },
      seconds: 600,
    },
  },
  companion: {
    tier: 8,
    sharePrices: [30, 60, 100, 150, 220],
    firstFormAt: 2,
    adultAt: 5,
    pureAt: 4,
    affinityPercent: 150,
    species: [{ affinity: "resilience" }, { affinity: "mobility" }, { affinity: "predation" }],
    families: {
      metabolism: {
        stat: "sugarProduction",
        bonus: [8, 12, 18],
        weakness: { stat: "attack", percent: [-5, -10] },
      },
      predation: {
        stat: "attack",
        bonus: [10, 15, 22],
        weakness: { stat: "defense", percent: [-6, -12] },
      },
      mobility: {
        stat: "travelTime",
        bonus: [-10, -15, -22],
        weakness: { stat: "carry", percent: [-6, -12] },
      },
      resilience: {
        stat: "defense",
        bonus: [15, 22, 32],
        weakness: { stat: "travelTime", percent: [6, 12] },
      },
    },
  },
  genes: { tier: 8, lineageGenes: 3 },
  lineages: {
    metabolism: { stat: "sugarProduction", percent: 20 },
    predation: { stat: "attack", percent: 20 },
    mobility: { stat: "travelTime", percent: -25 },
    resilience: { stat: "defense", percent: 30 },
  },
  energy: { max: 10, regenSeconds: 1200 },
  troops: TROOPS,
  paths: PATHS,
  training: { maxSpendPercent: 90, queueSize: 5 },
  troopUpkeep: { milliPerSecond: 9, famineSeconds: 60, faminePercent: 10 },
  hunt: {
    strongMultiplier: 2,
    strikeWindowSeconds: 8,
    strikeAttackPercent: 100,
    preyLossPercent: 10,
    bands: [
      { energy: 1, seconds: 60, power: 6, proteins: 5, restSeconds: 180 },
      { energy: 2, seconds: 180, power: 25, proteins: 25, restSeconds: 600 },
      { energy: 3, seconds: 600, power: 70, proteins: 70, restSeconds: 1800 },
    ],
  },
  quests: {
    tier: 4,
    perDay: 3,
    pool: {
      tapSugar: { tier: 4, challenge: false, min: 5, max: 12 },
      build: { tier: 4, challenge: false, min: 1, max: 2 },
      upgradeStore: { tier: 4, challenge: false, min: 1, max: 1 },
      expeditions: { tier: 4, challenge: false, min: 2, max: 4 },
      bricksFromMap: { tier: 4, challenge: false, min: 40, max: 90 },
      sugarFromMap: { tier: 4, challenge: false, min: 100, max: 250 },
      farExpedition: { tier: 4, challenge: false, min: 1, max: 1 },
      trainCells: { tier: 4, challenge: false, min: 3, max: 6 },
      winHunts: { tier: 4, challenge: false, min: 1, max: 2 },
      strikeWin: { tier: 4, challenge: false, min: 1, max: 1 },
      cleanHunt: { tier: 4, challenge: false, min: 1, max: 1 },
      mutate: { tier: 4, challenge: false, min: 1, max: 1 },
      spyRival: { tier: 5, challenge: false, min: 1, max: 2 },
      challengeFarHunt: { tier: 4, challenge: true, min: 1, max: 1 },
      challengeHunts: { tier: 4, challenge: true, min: 3, max: 4 },
      challengeExpeditions: { tier: 4, challenge: true, min: 6, max: 8 },
      challengeStrikes: { tier: 4, challenge: true, min: 2, max: 3 },
      challengeCleanHunts: { tier: 4, challenge: true, min: 2, max: 2 },
      challengeRaid: { tier: 5, challenge: true, min: 1, max: 1 },
      challengeRaids: { tier: 5, challenge: true, min: 2, max: 3 },
    },
  },
  chests: {
    normal: { sugar: 80, bricks: 40, proteins: 6, energy: 2 },
    challenge: { sugar: 200, bricks: 100, proteins: 15, energy: 4 },
    challengeDraws: 2,
  },
  rivals: RIVALS,
  ocean: OCEAN,
  power: {
    perOrganelleLevel: 20,
    perMutation: 30,
    perEvolutionLevel: 15,
    perZone: 100,
    perTroop: 5,
  },
  ranking: {
    tier: 7,
    median: {
      cell: [
        [1, 300],
        [4, 900],
        [9, 1700],
        [13, 2200],
        [17, 2550],
        [21, 2800],
        [27, 3000],
      ],
      troops: [
        [1, 100],
        [4, 300],
        [9, 2400],
        [13, 3600],
        [17, 5200],
        [21, 10000],
        [25, 11300],
        [27, 12600],
      ],
      loot: [
        [1, 0],
        [4, 300],
        [9, 2000],
        [13, 5000],
        [19, 13000],
        [27, 30000],
      ],
      defense: [
        [1, 0],
        [9, 7],
        [27, 21],
      ],
    },
    drive: [
      [0, 5],
      [10, 15],
      [35, 47],
      [50, 100],
      [65, 140],
      [85, 220],
      [95, 430],
      [99, 650],
      [100, 800],
    ],
    spread: { cell: 15, troops: 100, loot: 100, defense: 10 },
    pacePercent: 20,
    quit: { belowPercentile: 30, fromDay: 3, toDay: 21 },
  },
  leagues: [
    { topPercent: 1, rewardPercent: 300 },
    { topPercent: 5, rewardPercent: 200 },
    { topPercent: 15, rewardPercent: 150 },
    { topPercent: 35, rewardPercent: 110 },
    { topPercent: 65, rewardPercent: 80 },
    { topPercent: 100, rewardPercent: 50 },
  ],
  leagueReward: { sugar: 100, bricks: 50, proteins: 10 },
  predators: {
    sector: 14,
    chancePercent: 55,
    epochHours: 12,
    energy: 2,
    levels: [
      { power: 30, proteins: 30 },
      { power: 80, proteins: 90 },
      { power: 180, proteins: 220 },
    ],
  },
  events: EVENTS,
  /**
   * Le Noyau, « hôtel de ville » de la cellule : chaque niveau au-delà du premier ajoute un peu
   * à toutes les statistiques ; aucun organite ne le dépasse, sauf la Vacuole d'un niveau (il
   * faut bien qu'elle contienne le prix du Noyau suivant).
   */
  nucleusRule: { statPercentPerLevel: 2, storageAhead: 1 },
  /**
   * Les rangs 6 à 20 : chaque rang coûte 65 % de plus que le précédent (la réserve grandit au
   * même rythme). Assez cher pour qu'un joueur présent dépense ce qu'il produit, et pille pour
   * lancer son prochain chantier (ADR 0080, décision 3).
   */
  higherRanks: {
    maxLevel: 20,
    costGrowthPercent: 165,
    timeGrowthPercent: 170,
    minMinutesPerLevel: 90,
  },
  apex: {
    tier: 12,
    nucleusLevel: 15,
    cost: { sugar: 20000, bricks: 15000, proteins: 1200 },
    hours: 24,
    firstDay: 22,
    perDay: 40,
    rewards: [
      { toPlace: 1, boosts: 20, sugar: 20000, bricks: 15000, proteins: 3000 },
      { toPlace: 10, boosts: 12, sugar: 12000, bricks: 9000, proteins: 1800 },
      { toPlace: 50, boosts: 6, sugar: 6000, bricks: 4500, proteins: 900 },
      { toPlace: 150, boosts: 3, sugar: 3000, bricks: 2000, proteins: 400 },
      { toPlace: 500, boosts: 1, sugar: 1000, bricks: 700, proteins: 150 },
    ],
  },
  drills: {
    tier: 8,
    maxLevel: 8,
    cost: { sugar: 300, bricks: 200, proteins: 40 },
    costGrowthPercent: 200,
    powers: {
      fury: { stat: "attack", percentPerLevel: 2 },
      guard: { stat: "defense", percentPerLevel: 3 },
      survival: { stat: "losses", percentPerLevel: -5 },
      haste: { stat: "trainTime", percentPerLevel: -4 },
    },
  },
  crisis: CRISIS,
  contest: {
    tier: 7,
    days: 7,
    top: 50,
    themes: ["power", "troops", "loot", "power"],
    rewards: [
      { toRank: 1, boosts: 10, sugar: 1500, bricks: 1000, proteins: 300 },
      { toRank: 3, boosts: 6, sugar: 1000, bricks: 700, proteins: 200 },
      { toRank: 10, boosts: 4, sugar: 700, bricks: 450, proteins: 120 },
      { toRank: 25, boosts: 2, sugar: 400, bricks: 250, proteins: 60 },
      { toRank: 50, boosts: 1, sugar: 250, bricks: 150, proteins: 30 },
    ],
  },
  rewardChests: { kept: 30 },
  boost: { minutes: 60 },
  buildQueue: { tier: 4, size: 3 },
  alliance: {
    tier: 9,
    /**
     * Le chef de bannière : élu par les espèces humaines du banc. Le vote s'ouvre deux jours
     * après l'ouverture des alliances ; le chef déclare la guerre et fait la paix.
     */
    leader: { voteAfterDays: 2 },
    /**
     * La discussion d'alliance, en texte libre, entre humains du banc seulement. Des messages
     * courts, quelques-uns par minute, gardés une semaine ; un message signalé par plusieurs
     * membres est masqué.
     */
    chat: { maxLength: 280, perMinute: 3, keepDays: 7, hideAfterReports: 2 },
    memberBonusPercent: 5,
    nearCells: 30,
    freeHours: 24,
    tech: { maxLevel: 5, needBase: 400, needGrowthPercent: 200, memberPointsPerDay: 50 },
    techs: {
      network: {
        branch: "growth",
        stats: ["sugarProduction", "bricksProduction"],
        percentPerLevel: 2,
      },
      reserves: { branch: "growth", stats: ["storage"], percentPerLevel: 4 },
      worksites: { branch: "growth", stats: ["buildTime"], percentPerLevel: -3 },
      pack: { branch: "conquest", stats: ["attack"], percentPerLevel: 3 },
      looting: { branch: "conquest", stats: ["carry"], percentPerLevel: 4 },
      currents: { branch: "conquest", stats: ["travelTime"], percentPerLevel: -3 },
      membrane: { branch: "bulwark", stats: ["defense"], percentPerLevel: 3 },
      reinforcements: { branch: "bulwark", stats: [], percentPerLevel: 15 },
      sharedUpkeep: { branch: "bulwark", stats: ["upkeep"], percentPerLevel: -3 },
    },
    donation: { cost: { sugar: 100, bricks: 60 }, points: 40, recommendedPercent: 150, perDay: 20 },
    officerPoints: 600,
    /** Un banc : les espèces humaines d'une même bannière, pas plus de tant. */
    benchHumans: 20,
    help: { perDay: 30, start: 5, minutes: 30, credits: 10, points: 2, buildPercent: 20 },
    reinforcements: { cells: 25, percent: 2 },
    gift: {
      sugar: 80,
      bricks: 50,
      proteins: 10,
      energy: 2,
      levels: [
        { from: 1, percent: 100 },
        { from: 5, percent: 150 },
        { from: 12, percent: 220 },
        { from: 25, percent: 300 },
      ],
    },
    shop: {
      energy: { price: 150, amount: 5 },
      ration: { price: 450, proteins: 60 },
      shield: { price: 700, hours: 4 },
      instant: { price: 1600 },
    },
  },
  mutationPrices: [20, 50, 100],
  expedition: {
    cancelSpeedup: 10,
    placesPerBand: 2,
    bands: [
      { energy: 1, seconds: 30, sugar: 60, bricks: 20, restSeconds: 120 },
      { energy: 2, seconds: 180, sugar: 150, bricks: 50, restSeconds: 600 },
      { energy: 3, seconds: 600, sugar: 400, bricks: 120, restSeconds: 1800 },
    ],
  },
  world: {
    organisms: 500,
    playerSpacing: 1000,
    placeCell: 400,
    placeChancePercent: 60,
    sugarChancePercent: 45,
    minDistance: 150,
    searchCells: 3,
  },
});
