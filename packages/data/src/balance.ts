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
import { ORGANELLES } from "./organelles";
import { EVOLUTIONS } from "./evolutions";
import { NUCLEUS_ROTATION, TROOP_RANKS } from "./progression";

export const BALANCE: Balance = BalanceSchema.parse({
  tap: { yieldMilli: 100, minIntervalMs: 100, burst: 30 },
  baseStorage: { sugar: 80, bricks: 100, proteins: 100 },
  // Une nuit de production gardée pendant les dix premiers jours (ADR 0141).
  startReserve: { lastDay: 10, hours: 7 },
  modifierFloorPercent: -75,
  upgrade: { costGrowthPercent: 160, timeGrowthPercent: 150 },
  organelles: ORGANELLES,
  /**
   * Les douze gènes, rangés dans la grille (ADR 0112) : une colonne par famille, une ligne par
   * rang. La ligne 1 ne parle que de ce qui existe au palier 2 ; la ligne 3 donne les gros
   * avantages. La Poche digestive est de la Prédation, la Voracité du Métabolisme.
   */
  mutations: {
    fastMetabolism: {
      stat: "sugarProduction",
      percent: 20,
      trait: "glow",
      family: "metabolism",
      row: 1,
    },
    digestivePouch: {
      stat: "bricksProduction",
      percent: 25,
      trait: "pouch",
      family: "predation",
      row: 1,
    },
    swiftCilia: { stat: "gather", percent: 15, trait: "longCilia", family: "mobility", row: 1 },
    thickWall: { stat: "storage", percent: 25, trait: "thickWall", family: "resilience", row: 1 },
    thrift: { stat: "buildCost", percent: -10, trait: "spots", family: "metabolism", row: 2 },
    harpoon: { stat: "carry", percent: 30, trait: "darts", family: "predation", row: 2 },
    quickDivision: { stat: "buildTime", percent: -20, trait: "buds", family: "mobility", row: 2 },
    armorPlates: { stat: "defense", percent: 25, trait: "plates", family: "resilience", row: 2 },
    voracity: { stat: "huntProteins", percent: 35, trait: "mouth", family: "metabolism", row: 3 },
    swarming: { stat: "trainTime", percent: -40, trait: "swarm", family: "predation", row: 3 },
    flagellum: { stat: "travelTime", percent: -20, trait: "whip", family: "mobility", row: 3 },
    dormancy: { stat: "upkeep", percent: -25, trait: "cyst", family: "resilience", row: 3 },
  },
  /**
   * La grille des gènes (ADR 0112) : les paliers où s'ouvrent ses lignes, les gènes pris par
   * ligne, et le prix d'une ligne, le carré de celui de la ligne d'avant (base, base², base⁴).
   */
  geneGrid: { rowTiers: [2, 8, 11], perRow: 2, price: { resource: "sugar", base: 20 } },
  research: {
    tier: 7,
    // Il faut un Plasmide du même niveau que celui qu’on exprime. Vingt niveaux, chacun 50 % plus
    // cher et 30 % plus long que le précédent (ADR 0145) : les recherches absorbent ce que donnent
    // les coffres, et le joueur présent finit ses organites vers le jour 23.
    maxLevel: 20,
    costGrowthPercent: 150,
    timeGrowthPercent: 130,
    // Aucune ressource d’un niveau ne coûte plus que la réserve de la Vacuole 20 au Noyau 20, sans
    // autre bonus (839 386) : sans ce plafond, les briques des niveaux 19 et 20 (886 735 et
    // 1 330 102) ne tenaient que grâce à l’évolution Réserve. Seuls ces deux niveaux changent ;
    // baisser le prix de base des briques (375 au lieu de 600) faisait finir le joueur présent au
    // jour 20 (propriétaire, 21/12/2026, question 5, ADR 0145).
    maxPrice: 839_000,
    // Le bonus suit une courbe (propriétaire, 20/12/2026, sur « x1.5 par lvl » : « c'était le
    // prix des recherches et le bonus qu'elles donnaient », puis « 1.12% par niveau alors ») :
    // chaque niveau rapporte 12 % de plus que le précédent. Au niveau 12, une évolution donne ce
    // qu'elle donnait avant (12 × son pourcentage par niveau) ; une réduction s'arrête à −60 %.
    // Calée au niveau 15, le joueur présent finissait au jour 25 en médiane des neuf mondes (jours
    // 22 à 26) ; au niveau 10 ou 11, entre le jour 21 et le jour 23, le jour 21 dans trois ou
    // quatre mondes sur neuf (ADR 0145, mesures de quatre calages).
    bonusGrowthPercent: 112,
    bonusAnchorLevel: 12,
    reductionFloorPercent: -60,
  },
  evolutions: EVOLUTIONS,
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
    perDay: 5,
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
    // « Mettons 2h alors » (propriétaire, 19/12/2026, ADR 0145) : deux heures de production au moins.
    productionHours: 2,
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
      // Les armées des organismes simulés suivent celles des joueurs : relevées du jour 9 à la fin
      // avec les coffres, leurs accélérateurs et les recherches à vingt niveaux (ADR 0145). Le
      // joueur présent était premier du classement 11 jours sur 19 ; il redevient « rarement la
      // tête ».
      troops: [
        [1, 100],
        [4, 300],
        [9, 3300],
        [13, 7000],
        [17, 12000],
        [21, 14000],
        [25, 15000],
        [27, 16000],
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
  /**
   * Les protéines des prédateurs : près de deux fois celles d'avant le retrait de l'Estomac (30,
   * 90 et 220), qui en ajoutait 10 % par niveau à chaque chasse (ADR 0135). Sur la saison, le
   * joueur présent en range autant qu'avec l'Estomac. Mesures : journal d'équilibrage.
   */
  predators: {
    sector: 14,
    chancePercent: 55,
    epochHours: 12,
    energy: 2,
    levels: [
      { power: 30, proteins: 55 },
      { power: 80, proteins: 160 },
      { power: 180, proteins: 400 },
    ],
  },
  events: EVENTS,
  /**
   * Le Noyau, « hôtel de ville » de la cellule : chaque niveau au-delà du premier ajoute un peu
   * à toutes les statistiques ; aucun organite ne le dépasse, sauf la Vacuole d'un niveau (il
   * faut bien qu'elle contienne le prix du Noyau suivant). Son rang 2 coûte peu et se bâtit vite,
   * pour qu'il monte dans les dix premières minutes avec la seule production de la cellule ; les
   * rangs 3 et 4 rejoignent en progression régulière le prix et la durée ordinaires, qui reviennent
   * au rang 5 (ADR 0140).
   */
  nucleusRule: {
    statPercentPerLevel: 2,
    storageAhead: 1,
    firstRank: { sugar: 120, bricks: 40, seconds: 90 },
    regularFromRank: 5,
  },
  nucleusRotation: NUCLEUS_ROTATION,
  troopRanks: TROOP_RANKS,
  /**
   * Les rangs 6 à 12 : chaque rang coûte 65 % de plus que le précédent (ADR 0141 ; 70 % depuis
   * l'ADR 0135) ; dès le rang 13, 27 % de plus (la réserve grandit au même rythme) et dure 26 %
   * de plus : le chantier en cours couvre le temps d'amasser le prix du suivant. Assez cher pour
   * qu'un joueur présent dépense ce qu'il produit, et pille pour lancer son prochain chantier
   * (ADR 0080, décision 3) ; assez abordable pour que le joueur qui vient quatre fois par jour
   * sorte des eaux avant la fin (ADR 0141). Mesures : journal d'équilibrage.
   */
  higherRanks: {
    maxLevel: 20,
    costGrowthPercent: 165,
    timeGrowthPercent: 170,
    minMinutesPerLevel: 70,
    // Rangs 13 à 20 : ×1,26 de durée par rang (×1,24 un temps avec la courbe des évolutions, puis
    // ×1,26 de nouveau depuis le tirage séparé du rang des coffres, T1-2 ; ADR 0145).
    late: { fromLevel: 13, costGrowthPercent: 127, timeGrowthPercent: 126, minMinutesPerLevel: 20 },
  },
  apex: {
    tier: 12,
    allBuildingsLevel: 20,
    /**
     * Le dernier grand achat de la saison : avec tout au rang 20, le sucre n'a plus d'autre
     * emploi, et 20 000 ne pesaient plus rien (un quart d'heure de production). 200 000, c'est
     * deux heures : la réserve du joueur présent ne déborde pas dès sa sortie (ADR 0080). Mesures :
     * journal d'équilibrage (15/12/2026).
     */
    cost: { sugar: 200000, bricks: 15000, proteins: 1200 },
    hours: 24,
    /**
     * Les organismes simulés imitent des joueurs : le premier prend pied au début du jour 26
     * (ADR 0112). Depuis l'ADR 0141, le grand pilleur a tout au rang 20 au jour 22 et le joueur
     * présent au jour 23, puis 24 heures pour sortir des eaux : les simulés sortent après les
     * meilleurs joueurs, qui gardent les premières places de la terre ferme.
     * Douze par jour ensuite : le grand pilleur arrive parmi les dix premiers, le joueur présent
     * dans les cinquante premiers. Mesures : journal d'équilibrage (15/12/2026, 19/12/2026).
     */
    simulated: { firstDay: 26, perDay: 12 },
    /**
     * Sur la terre ferme, chaque organite gagne un rang au-delà du plus haut (ADR 0115, décision
     * 6) : « tous les bâtiments peuvent être améliorés oui de +1 ». Ce rang coûte, dure et agit
     * comme la suite des rangs, « sauf pour le stockage qui double » : la réserve y double.
     */
    landRanks: { levels: 1, storageGrowthPercent: 200 },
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
  buildQueue: { tier: 1, size: 5 },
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
  expedition: {
    cancelSpeedup: 10,
    placesPerBand: 2,
    bands: [
      { energy: 1, seconds: 30, sugar: 60, bricks: 20, restSeconds: 120 },
      { energy: 2, seconds: 180, sugar: 150, bricks: 50, restSeconds: 600 },
      { energy: 3, seconds: 600, sugar: 400, bricks: 120, restSeconds: 1800 },
    ],
  },
  sorties: { places: 3 },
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
