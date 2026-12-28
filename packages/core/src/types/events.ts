// Les événements qu'un calcul renvoie : ce qui est arrivé, et quand.
import type {
  AllianceShopId,
  AllianceTechId,
  ApexLineage,
  BannerId,
  BoostTarget,
  ChestRank,
  ChestReward,
  DrillId,
  EvolutionId,
  PathFork,
  PathId,
  HeroId,
  MutationId,
  OrganelleId,
  RankingId,
  ResourceId,
  RewardChestKind,
  TroopId,
  TutorialId,
  TurnbackReason,
} from "@o27/data";
import type { Battle, HeroTraining, SpySeen } from "./combat";

export type GameEvent =
  /** Un coffre de héros ouvert (ADR 0135) : un héros entier (`cells` à 0) ou de ses cellules. */
  | {
      readonly type: "heroChestOpened";
      readonly at: number;
      readonly hero: HeroId;
      readonly cells: number;
      /** Un coffre d'arrivée : jamais mieux que Commun. */
      readonly arrival: boolean;
      readonly guaranteed: boolean;
      /** Le rang du coffre (ADR 0139) : il fixe ses cellules et ses accélérateurs. */
      readonly rank: ChestRank;
      /** Les accélérateurs que donne ce coffre. */
      readonly boosts: number;
      readonly amber: number;
      /** Les cellules du héros qui restent réunies après ce coffre, comptées par le moteur. */
      readonly gathered: number;
    }
  | { readonly type: "heroGained"; readonly at: number; readonly hero: HeroId }
  | {
      readonly type: "heroDoubled";
      readonly at: number;
      readonly hero: HeroId;
      readonly cells: number;
    }
  | {
      readonly type: "heroStarred";
      readonly at: number;
      readonly hero: HeroId;
      readonly stars: number;
      readonly cells: number;
      readonly amber: number;
    }
  | {
      readonly type: "heroDevoured";
      readonly at: number;
      readonly eater: HeroId;
      readonly eaten: HeroId;
      readonly levels: number;
      readonly level: number;
    }
  /** Des coffres de héros gagnés : les tâches du jour (ADR 0135). */
  | { readonly type: "heroChestsEarned"; readonly at: number; readonly count: number }
  | { readonly type: "harvested"; readonly at: number; readonly amount: number }
  | {
      readonly type: "constructionStarted";
      readonly at: number;
      readonly organelle: OrganelleId;
      readonly toLevel: number;
      readonly endsAt: number;
    }
  | {
      readonly type: "constructionQueued";
      readonly at: number;
      readonly organelle: OrganelleId;
      readonly toLevel: number;
    }
  | {
      readonly type: "constructionUnqueued";
      readonly at: number;
      readonly organelle: OrganelleId;
      readonly toLevel: number;
    }
  | {
      readonly type: "constructionDone";
      readonly at: number;
      readonly organelle: OrganelleId;
      readonly level: number;
    }
  | { readonly type: "tierReached"; readonly at: number; readonly tier: number }
  /**
   * Les gènes pris dans une ligne de la grille (ADR 0112), dans l'ordre du joueur, et ce que la
   * ligne a coûté, en millionièmes de sa ressource. La dernière ligne annonce l'APEX.
   */
  | {
      readonly type: "genesChosen";
      readonly at: number;
      readonly row: number;
      readonly genes: readonly MutationId[];
      readonly price: number;
    }
  | {
      readonly type: "expeditionSent";
      readonly at: number;
      readonly place: string;
      readonly returnsAt: number;
    }
  | {
      readonly type: "expeditionCancelled";
      readonly at: number;
      readonly place?: string;
      readonly drawn?: number;
      readonly returnsAt: number;
    }
  | {
      readonly type: "expeditionReturned";
      readonly at: number;
      readonly place: string;
      readonly resource: ResourceId;
      /** Ce qui est entré dans la réserve, et ce qui a débordé. */
      readonly gained: number;
      readonly lost: number;
      readonly cancelled: boolean;
      readonly tripMs?: number;
    }
  /**
   * Des cellules filles sont nées, la dernière à `at` : `count` d'un coup. Les résultats
   * d'ordres enregistrés avant les naissances par lots n'ont pas `count` : une naissance.
   */
  | {
      readonly type: "troopBorn";
      readonly at: number;
      readonly troop: TroopId;
      readonly count?: number;
    }
  | {
      readonly type: "troopSpliced";
      readonly at: number;
      readonly troop: TroopId;
      readonly into: TroopId;
      readonly count: number;
    }
  | {
      readonly type: "huntSent";
      readonly at: number;
      readonly prey: string;
      readonly arrivesAt: number;
      readonly returnsAt: number;
    }
  | {
      readonly type: "huntCancelled";
      readonly at: number;
      readonly prey?: string;
      readonly returnsAt: number;
    }
  | {
      readonly type: "huntResolved";
      readonly at: number;
      readonly prey?: string;
      readonly won: boolean;
      readonly struck: boolean;
      readonly losses: Readonly<Record<TroopId, number>>;
    }
  | {
      readonly type: "huntReturned";
      readonly at: number;
      readonly prey: string;
      readonly won: boolean;
      /** Protéines entrées dans la réserve, et protéines qui ont débordé. */
      readonly gained: number;
      readonly lost: number;
      readonly losses: number;
      readonly cancelled: boolean;
      readonly tripMs?: number;
      readonly battle?: Battle;
      readonly leader?: HeroId;
      readonly trained?: HeroTraining;
    }
  | {
      readonly type: "chestOpened";
      readonly at: number;
      readonly index: number;
      readonly challenge: boolean;
      /** Contenu, en unités entières. */
      readonly loot: Readonly<Partial<Record<ChestReward, number>>>;
    }
  | {
      readonly type: "rivalSpied";
      readonly at: number;
      readonly rival: string;
      /** Le niveau du rapport : celui des Récepteurs. */
      readonly level: number;
      /** Ce que la sonde a vu (ADR 0146) : le rapport d'espionnage du journal. */
      readonly seen: SpySeen;
    }
  /** Les Récepteurs du rival étaient plus hauts : la sonde est perdue. */
  | { readonly type: "rivalSpyFailed"; readonly at: number; readonly rival: string }
  | {
      readonly type: "raidSent";
      readonly at: number;
      readonly rival: string;
      readonly arrivesAt: number;
      readonly returnsAt: number;
    }
  | {
      readonly type: "raidCancelled";
      readonly at: number;
      readonly rival?: string;
      readonly returnsAt: number;
    }
  /** La cible humaine était à l'abri à l'arrivée : le groupe rentre sans combattre. */
  | { readonly type: "raidBounced"; readonly at: number; readonly rival: string }
  | {
      readonly type: "escortSent";
      readonly at: number;
      readonly attack: string;
      readonly slot: number;
      readonly arrivesAt: number;
    }
  | {
      readonly type: "escortReturned";
      readonly at: number;
      readonly slot: number;
      /** L'allié a tenu ; faux s'il a été pillé, ou si les renforts n'ont pas combattu. */
      readonly held: boolean;
      readonly fought: boolean;
      readonly losses: number;
      readonly battle?: Battle;
    }
  | {
      readonly type: "raidResolved";
      readonly at: number;
      readonly rival?: string;
      readonly won: boolean;
      readonly struck: boolean;
      readonly losses: Readonly<Record<TroopId, number>>;
      readonly battle: Battle;
    }
  | {
      readonly type: "raidReturned";
      readonly at: number;
      readonly rival: string;
      readonly won: boolean;
      /** Butin entré dans la réserve, par ressource, et total qui a débordé. */
      readonly gained: Readonly<Record<ResourceId, number>>;
      readonly lost: number;
      readonly losses: number;
      /** Accélérations gagnées : le premier pillage réussi contre un nouvel ennemi (ADR 0080). */
      readonly boosts: number;
      readonly cancelled: boolean;
      readonly battle?: Battle;
      readonly versus?: true;
      readonly leader?: HeroId;
      readonly trained?: HeroTraining;
    }
  /** Un rival a attaqué le joueur et a été repoussé. */
  | { readonly type: "migrated"; readonly at: number; readonly zone: number }
  /** Un petit déplacement part vers la case x:y ; il y arrivera à `arrivesAt` (R-141). */
  | {
      readonly type: "moveStarted";
      readonly at: number;
      readonly x: number;
      readonly y: number;
      readonly arrivesAt: number;
    }
  /** La cellule s'est installée à la case x:y : celle visée, ou la plus proche qui était libre. */
  | { readonly type: "cellMoved"; readonly at: number; readonly x: number; readonly y: number }
  | {
      readonly type: "evolutionDone";
      readonly at: number;
      readonly evolution: EvolutionId;
      readonly level: number;
    }
  /** La recherche au Réticulum s'achève : ce rang de cellules filles est acquis (lot 3). */
  | { readonly type: "troopRankDone"; readonly at: number; readonly rank: number }
  /** Des cellules filles sont mortes de faim : la réserve de sucre était vide. */
  | { readonly type: "troopsStarved"; readonly at: number; readonly count: number }
  | {
      readonly type: "leagueReward";
      readonly at: number;
      /** 0 = la plus haute ligue. */
      readonly league: number;
      readonly rank: number;
      readonly loot: Readonly<Record<ResourceId, number>>;
    }
  | {
      readonly type: "allianceJoined";
      readonly at: number;
      readonly banner: BannerId;
      /** Recruté d'office à l'ouverture des alliances. */
      readonly auto: boolean;
    }
  | {
      readonly type: "allianceDonated";
      readonly at: number;
      readonly tech: AllianceTechId;
      readonly points: number;
      readonly count?: number;
    }
  | {
      readonly type: "allianceSaid";
      readonly at: number;
      readonly hello: boolean;
      readonly emoji: boolean;
    }
  | {
      readonly type: "evolutionStarted" | "evolutionUndone";
      readonly at: number;
      readonly evolution: EvolutionId;
      readonly level: number;
    }
  | { readonly type: "alliesHelped"; readonly at: number; readonly count: number }
  /** Les alliés ont raccourci le chantier en cours. */
  | { readonly type: "buildHelped"; readonly at: number; readonly savedMs: number }
  | { readonly type: "leaderVoted"; readonly at: number; readonly slot: number }
  | { readonly type: "warDeclared"; readonly at: number; readonly banner: BannerId }
  | { readonly type: "peaceMade"; readonly at: number; readonly banner: BannerId }
  | {
      readonly type: "allianceGift";
      readonly at: number;
      readonly loot: Readonly<Record<ResourceId, number>>;
      readonly energy: number;
    }
  | { readonly type: "allianceBought"; readonly at: number; readonly item: AllianceShopId }
  /** Le Léviathan a frappé la cellule : la défense a cédé. */
  | {
      readonly type: "leviathanStruck";
      readonly at: number;
      readonly event: string;
      readonly sugar: number;
      readonly bricks: number;
      readonly proteins: number;
      readonly troopsLost: number;
      readonly battle: Battle;
      readonly trained?: HeroTraining;
    }
  | {
      readonly type: "leviathanRepelled";
      readonly at: number;
      readonly event: string;
      readonly battle: Battle;
      readonly trained?: HeroTraining;
    }
  | { readonly type: "boostGained"; readonly at: number; readonly count: number }
  /** La lignée du joueur a pris pied sur la terre ferme. */
  | {
      readonly type: "apexReached";
      readonly at: number;
      readonly place: number;
      readonly lineage: ApexLineage;
    }
  /** Une branche des 27 chemins, prise pour toute la saison. */
  | {
      readonly type: "pathChosen";
      readonly at: number;
      readonly fork: PathFork;
      readonly path: PathId;
    }
  | {
      readonly type: "drillLearned";
      readonly at: number;
      readonly power: DrillId;
      readonly level: number;
    }
  /** Un tuto fini pour la première fois : sa petite récompense, en unités entières. */
  | {
      readonly type: "tutorialRewarded";
      readonly at: number;
      readonly tutorial: TutorialId;
      readonly loot: Readonly<Record<ResourceId, number>>;
    }
  | { readonly type: "chestEarned"; readonly at: number; readonly kind: RewardChestKind }
  /** Un concours de la semaine s'achève : le rang du joueur et sa progression. */
  | {
      readonly type: "contestEnded";
      readonly at: number;
      readonly week: number;
      readonly theme: RankingId;
      readonly rank: number;
      readonly score: number;
    }
  | {
      readonly type: "rewardOpened";
      readonly at: number;
      readonly kind: RewardChestKind;
      readonly level: number;
      readonly loot: {
        readonly sugar: number;
        readonly bricks: number;
        readonly proteins: number;
        readonly energy: number;
        readonly boosts: number;
      };
      /** Ouvert tout seul, parce que le joueur en avait trop en attente. */
      readonly auto: boolean;
    }
  | {
      readonly type: "boostUsed";
      readonly at: number;
      readonly target: BoostTarget;
      readonly savedMs: number;
    }
  | {
      readonly type: "attackRepelled";
      readonly at: number;
      readonly rival: string;
      /** Cellules filles perdues en défendant. */
      readonly troopsLost: number;
      readonly battle: Battle;
      readonly versus?: true;
      readonly trained?: HeroTraining;
    }
  /** Le rival annoncé n’est pas venu : son groupe a fait demi-tour, sans combat (ADR 0105). */
  | {
      readonly type: "attackTurnedBack";
      readonly at: number;
      readonly rival: string;
      readonly reason: TurnbackReason;
    }
  /** Un rival a attaqué le joueur et a pris une part de ses réserves. */
  | {
      readonly type: "attackSuffered";
      readonly at: number;
      readonly rival: string;
      readonly sugar: number;
      readonly bricks: number;
      readonly proteins: number;
      readonly troopsLost: number;
      readonly battle: Battle;
      readonly versus?: true;
      readonly trained?: HeroTraining;
    };
