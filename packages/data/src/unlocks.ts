/**
 * La table de déblocage : la source unique de la complexité progressive.
 * Le moteur, le serveur et l'interface la lisent tous les trois.
 * Une mécanique dont le palier n'est pas atteint n'existe pas pour le joueur.
 */
import { z } from "zod";
import { COUNTER_IDS, ORDER_TYPES, UI_ELEMENT_IDS } from "./ids";
import type { OrderType, OrganelleId, UiElementId } from "./ids";

const positiveInt = z.number().int().positive();

/** Un palier de la table : ce qu'il demande, et ce qu'il ouvre. */
export const UnlockSchema = z.strictObject({
  tier: z.number().int().nonnegative(),
  /** Ce que le joueur doit avoir accompli. `null` : rien à accomplir. */
  condition: z.strictObject({ counter: z.enum(COUNTER_IDS), atLeast: positiveInt }).nullable(),
  /** Jour de saison minimal (1 = premier jour). `null` : pas de date. */
  minDay: positiveInt.nullable(),
  /** Éléments d'interface qui apparaissent à ce palier. */
  ui: z.array(z.enum(UI_ELEMENT_IDS)),
  /** Ordres qui deviennent autorisés à ce palier. */
  orders: z.array(z.enum(ORDER_TYPES)),
});
export type Unlock = z.infer<typeof UnlockSchema>;

export const UNLOCKS: readonly Unlock[] = z.array(UnlockSchema).parse([
  {
    tier: 0,
    condition: null,
    minDay: null,
    ui: ["cell", "sugarCounter", "heroes"],
    // Ouvrir les coffres d'arrivée et placer ses héros n'attendent rien (ADR 0135, 0139).
    orders: ["harvest", "claimTutorial", "choosePigment", "openHeroChest", "assignHero"],
  },
  {
    tier: 1,
    condition: { counter: "harvests", atLeast: 10 },
    minDay: null,
    ui: ["buildSlots", "productionRate", "constructionTimer", "buildQueue"],
    orders: ["build", "undoStart", "unqueue"],
  },
  {
    tier: 2,
    condition: { counter: "organellesBuilt", atLeast: 3 },
    minDay: null,
    ui: ["bricksCounter", "upgradeButton", "mutationChoice", "creatureTraits"],
    orders: ["upgrade", "chooseMutation", "chooseGenes"],
  },
  {
    tier: 3,
    condition: { counter: "mutationsChosen", atLeast: 1 },
    minDay: null,
    ui: ["map", "energy"],
    orders: ["sendExpedition", "cancelExpedition"],
  },
  {
    tier: 4,
    condition: { counter: "mapHarvests", atLeast: 5 },
    minDay: null,
    ui: ["troops", "hunt", "stock", "dailyQuests", "autoHarvest", "heroGrowth"],
    orders: [
      "trainTroop",
      "sendHunt",
      "strikeHunt",
      "cancelHunt",
      "buyMutation",
      "claimQuest",
      "openReward",
      "setAutoHarvest",
      // Monter et dévorer, avec l'ambre des combats (`HEROES.growTier`, ADR 0135, 0139).
      "levelUpHero",
      "devourHero",
    ],
  },
  {
    tier: 5,
    condition: { counter: "huntsWon", atLeast: 1 },
    minDay: 2,
    ui: ["rivals", "spy", "raid", "defense", "protections"],
    orders: ["spyRival", "sendRaid", "strikeRaid", "cancelRaid", "goAway", "setNight"],
  },
  {
    tier: 6,
    // À partir d'ici, tout s'ouvre à date fixe : le joueur voit le compte à rebours.
    condition: null,
    minDay: 3,
    ui: ["worldMap", "deposits", "migration", "calendar"],
    orders: ["gather", "migrate", "moveCell"],
  },
  {
    tier: 7,
    condition: null,
    minDay: 4,
    ui: ["power", "ranking", "leagues", "contest", "predators", "evolutions"],
    // Le concours donne ses premiers accélérateurs : on peut s'en servir aussitôt.
    orders: ["huntPredator", "research", "useBoost"],
  },
  {
    tier: 8,
    condition: null,
    minDay: 5,
    ui: ["genome", "rank2Troops", "companion", "militaryResearch"],
    orders: ["tamePredator", "shareGene", "releaseCompanion", "drill", "researchRank"],
  },
  {
    tier: 9,
    condition: null,
    minDay: 9,
    ui: ["zoneEvents", "alliances", "gazette"],
    orders: [
      "huntLeviathan",
      "joinAlliance",
      "donate",
      "recommend",
      "helpAllies",
      "askHelp",
      "claimGift",
      "buyAlliance",
      "reinforceAlly",
      "voteLeader",
      "declareWar",
      "makePeace",
    ],
  },
  {
    tier: 10,
    condition: null,
    minDay: 13,
    ui: ["higherRanks"],
    orders: [],
  },
  {
    tier: 11,
    condition: null,
    minDay: 17,
    ui: ["speciesSheet", "crisis"],
    orders: [],
  },
  {
    // Plus de date pour la terre ferme (ADR 0104, décision 2A ; ADR 0106) : ce sont les
    // organites au niveau 20 qui ouvrent la sortie des eaux. Le palier vient avec le 11.
    tier: 12,
    condition: null,
    minDay: null,
    ui: ["apexRace", "museum"],
    orders: ["leaveWater"],
  },
]);

/**
 * Le palier où un élément de l'écran s'ouvre, lu dans la table ; l'infini s'il n'y est pas : la
 * seule recherche de ce palier, pour le moteur, le serveur, les données et les robots.
 */
export function elementTier(element: UiElementId): number {
  return UNLOCKS.find((unlock) => unlock.ui.includes(element))?.tier ?? Number.POSITIVE_INFINITY;
}

/**
 * Dernier palier livré aux joueurs. Le moteur ne fait jamais dépasser ce palier,
 * même si la condition du suivant est remplie : on livre un palier fini à la fois.
 */
export const MAX_RELEASED_TIER = 12;

/**
 * Les ordres d'une mécanique déjà construite mais pas encore ouverte (ADR 0077) : ils ne sont
 * dans aucun palier, et le moteur les refuse à tous les joueurs (`locked`). La tâche qui ouvre
 * la mécanique les range dans la table et les retire d'ici. `choosePath`, les 27 chemins : RJ-09
 * l'ouvre quand les trois fourches sont prêtes (ADR 0069). Les quatre ordres des héros sont
 * rangés depuis l'écran des héros (ADR 0139).
 */
export const UNOPENED_ORDERS: readonly OrderType[] = ["choosePath"];

/**
 * Ce que chaque bâtiment abrite (ADR 0104, décision 3A) : passé le palier, l’ordre demande
 * encore ce bâtiment au niveau 1. Le moteur, le serveur et l’interface lisent cette table ;
 * un refus nomme ce qui manque. La première ligne de la grille des gènes (`chooseGenes`) ne
 * demande rien : elle mène le tutoriel au palier 3 ; les suivantes demandent le Plasmide (ADR 0112) ; relâcher son compagnon reste toujours possible ; les autres
 * ordres d’alliance suivent l’appartenance à une bannière.
 */
export const ORDER_HOMES: Readonly<Partial<Record<OrderType, OrganelleId>>> = {
  buyMutation: "plasmid",
  research: "plasmid",
  tamePredator: "symbiosome",
  shareGene: "symbiosome",
  joinAlliance: "junctions",
  drill: "reticulum",
  researchRank: "reticulum",
};

/**
 * Les organites retirés (ADR 0135) : l'Emballeur et l'Estomac ne se bâtissent plus, ne
 * s'améliorent plus et n'agissent plus. Un niveau déjà bâti reste écrit dans la partie, sans
 * effet ; aucun rang du Noyau, aucun rang de cellules filles, ni l'APEX ne les demande.
 */
export const RETIRED_ORGANELLES: readonly OrganelleId[] = ["golgi", "lysosome"];

export const BIRTH_ORGANELLES: readonly OrganelleId[] = ["nucleus", "symbiosome"];

/** Premier palier où un joueur peut être attaqué. */
export const FIRST_ATTACKABLE_TIER = 5;
