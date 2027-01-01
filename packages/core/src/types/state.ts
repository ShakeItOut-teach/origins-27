// L'état d'un joueur et ce qui le compose.
import type {
  AllianceTechId,
  ApexLineage,
  BannerId,
  CounterId,
  DrillId,
  EssenceSource,
  EvolutionId,
  HeroId,
  MutationId,
  OrganelleId,
  PathFork,
  PathId,
  PlaceKind,
  QuestId,
  PigmentId,
  Portrait,
  ResourceId,
  RewardChestKind,
  TroopId,
  TutorialId,
  UndoTarget,
} from "@o27/data";
import type { SAVE_VERSION } from "../save-version";
import type { Duels, Escort, HumanIntel, Hunt, Raid, Report } from "./combat";
import type { Crowd } from "./crowd";

/** Une branche des 27 chemins prise par le joueur, et l'instant du choix (pour l'herbier). */
export interface PathChoice {
  readonly path: PathId;
  readonly at: number;
}

/** Les branches du joueur, fourche par fourche ; `null` tant qu'il n'a pas choisi. */
export type PathChoices = Readonly<Record<PathFork, PathChoice | null>>;

/**
 * Ce qu'on vient de lancer et qu'on peut encore annuler, tout rendu, jusqu'à `until` (QV-12) :
 * l'organite, l'évolution ou la troupe, et son niveau (pour une troupe, le nombre de naissances).
 */
export interface UndoWindow {
  readonly target: UndoTarget;
  readonly what: string;
  readonly level: number;
  readonly until: number;
  /** Ce qui a été payé, en millionièmes. */
  readonly paid: Readonly<Record<ResourceId, number>>;
}

/**
 * Le cliché de la dernière fois où le joueur lui-même a été vu : ce qu'il avait, à cet instant.
 * Le bilan d'une absence part de là, même si un combat a écrit sa partie entre-temps.
 */
export interface Presence {
  readonly at: number;
  readonly resources: Readonly<Record<ResourceId, number>>;
  readonly organelles: Readonly<Record<OrganelleId, number>>;
  readonly tier: number;
}

/** Un chantier en file, payé d'avance : il démarre quand le précédent s'achève. */
export interface QueuedBuild {
  readonly organelle: OrganelleId;
  readonly toLevel: number;
  /** Ce qui a été payé, rendu si on le retire de la file. En millionièmes. */
  readonly paid: { readonly sugar: number; readonly bricks: number };
}

export interface Construction {
  readonly organelle: OrganelleId;
  readonly toLevel: number;
  readonly endsAt: number;
  readonly durationMs: number;
  /** Les alliés sont déjà venus aider : on ne les rappelle pas pour le même chantier. */
  readonly helped: boolean;
}

/** L'alliance du joueur : sa bannière, ce qu'il y a apporté, et l'état de ses technologies. */
export interface Alliance {
  readonly banner: BannerId;
  /** Jusqu'à cet instant, on change de bannière sans rien perdre. */
  readonly freeUntil: number;
  /** Contribution du joueur ; elle fait de lui un Officier. */
  readonly points: number;
  /** Crédits à dépenser dans la boutique. */
  readonly credits: number;
  readonly day: number;
  readonly donations: number;
  readonly donationCredits: number;
  readonly helped: number;
  readonly gift: boolean;
  /** Points versés dans chaque technologie, par tous les membres, à l'instant `syncedAt`. */
  readonly tech: Readonly<Record<AllianceTechId, number>>;
  /** La technologie où les membres versent leurs points ; `null` quand tout est au maximum. */
  readonly recommended: AllianceTechId | null;
  readonly syncedAt: number;
  /** Le candidat pour qui le joueur a voté (sa place) ; absent s'il n'a pas voté. */
  readonly vote?: number;
}

/** Un coffre de récompense qui attend d'être ouvert. */
export interface RewardChest {
  readonly kind: RewardChestKind;
  /** Instant où il a été gagné. */
  readonly at: number;
  /** Pour un coffre de ligue : la ligue (0 = la plus haute). Sinon 0. */
  readonly level: number;
  readonly sugar: number;
  readonly bricks: number;
  readonly proteins: number;
  readonly energy: number;
  readonly boosts: number;
  readonly heroChests?: number;
}

/** Les combats du jour, pour la Gazette. */
export interface DailyRecord {
  readonly day: number;
  readonly wins: number;
  readonly losses: number;
}

export interface Expedition {
  readonly type: "expedition";
  /** Le lieu visé (sa case dans le monde). */
  readonly place: string;
  readonly kind: PlaceKind;
  /** Butin fixé au départ, en millionièmes d'unité. */
  readonly loot: number;
  /** Énergie dépensée au départ (rendue en cas d'annulation). */
  readonly energy: number;
  /** Temps de repos du lieu après le retour. */
  readonly restMs: number;
  readonly startedAt: number;
  readonly returnsAt: number;
  /** Rappelée par le joueur : elle revient à vide. */
  readonly cancelled: boolean;
  readonly plannedReturnsAt?: number;
  readonly auto?: true;
}

export type Sortie = Expedition | Hunt | Raid;

/** L'évolution que le Noyau est en train d'exprimer. */
export interface Research {
  readonly evolution: EvolutionId;
  readonly toLevel: number;
  readonly endsAt: number;
}

/** La recherche d'un rang de cellules filles, au Réticulum (lot 3, ADR 0104). */
export interface RankResearch {
  /** Le rang qu'elle ouvrira : celui qui suit le dernier acquis. */
  readonly rank: number;
  readonly endsAt: number;
}

/** Des cellules filles en train de naître, l'une après l'autre. */
export interface Training {
  readonly troop: TroopId;
  readonly remaining: number;
  /** Instant de la prochaine naissance. */
  readonly nextAt: number;
}

/**
 * Un lot de naissances en file, payé d'avance : il commence quand le lot d'avant s'achève
 * (ADR 0096). Depuis la version 22 de l'état.
 */
export interface QueuedTraining {
  readonly troop: TroopId;
  readonly count: number;
  /** Ce qui a été payé pour tout le lot, en millionièmes. */
  readonly paid: Readonly<Record<ResourceId, number>>;
}

export interface SpliceLot {
  readonly troop: TroopId;
  readonly into: TroopId;
  readonly count: number;
  readonly remaining: number;
  readonly at: number;
  readonly price: Readonly<Record<ResourceId, number>>;
}

export interface Splicing {
  readonly nextAt: number;
  readonly lots: readonly SpliceLot[];
}

export interface QuestAlly {
  readonly slot: number;
  readonly x: number;
  readonly y: number;
  readonly fromX: number;
  readonly fromY: number;
}

export interface QuestLaunch {
  readonly evolution: EvolutionId;
  readonly level: number;
}

export interface Quest {
  readonly id: QuestId;
  /** Objectif et avancement : un nombre de fois, ou une quantité en millionièmes d'unité. */
  readonly target: number;
  readonly progress: number;
  /** Un défi : facultatif, plus dur, avec un plus gros coffre. */
  readonly challenge: boolean;
  /** Son coffre a été ouvert. */
  readonly claimed: boolean;
  readonly toward?: QuestAlly;
  readonly launch?: QuestLaunch;
}

export interface DailyQuests {
  /** Jour de saison auquel ces quêtes appartiennent (1 = premier jour). */
  readonly day: number;
  readonly items: readonly Quest[];
}

/** Un héros que le joueur possède (ADR 0135). */
export interface OwnedHero {
  readonly level: number;
  readonly stars: number;
  readonly experience: number;
}

/** Les héros du joueur, leurs coffres et l'ambre (ADR 0135). Tout repart à zéro chaque saison. */
export interface Heroes {
  /** L'ambre en réserve, en unités entières. */
  readonly amber: number;
  /** Les coffres de héros à ouvrir, coffres d'arrivée compris. */
  readonly chests: number;
  /** Les coffres d'arrivée encore fermés : ils ne donnent que du Commun. */
  readonly arrival: number;
  /**
   * Les coffres de plus des tâches du jour encore fermés : ils tirent leur rang plus
   * généreusement (`HEROES.bonusRankPercent`). Ils s'ouvrent après ceux d'arrivée.
   */
  readonly bonus: number;
  /** Les coffres déjà ouverts cette saison : le numéro du suivant fixe son tirage. */
  readonly opened: number;
  /**
   * Les coffres de plus déjà ouverts cette saison (version 33) : le numéro du suivant fixe son
   * rang, à part du tirage du coffre, pour que le joueur ne puisse pas le choisir.
   */
  readonly bonusOpened: number;
  readonly promisedChest?: number;
  readonly leviathanDay?: number;
  /** Les cellules réunies de chaque héros. */
  readonly cells: Readonly<Record<HeroId, number>>;
  /** Les héros possédés. */
  readonly owned: Readonly<Partial<Record<HeroId, OwnedHero>>>;
  /** Le héros qui mène les attaques, et celui qui garde la cellule ; `null` : place vide. */
  readonly offense: HeroId | null;
  readonly defense: HeroId | null;
  readonly essences?: HeroEssences;
}

export interface MarchPlan {
  readonly hero: HeroId | null;
  readonly party: Readonly<Record<TroopId, number>>;
}

export interface Marches {
  readonly custom: boolean;
  readonly plans: readonly MarchPlan[];
}

export interface HeroEssences {
  readonly followed: HeroId | null;
  readonly waiting: number;
  readonly day: number;
  readonly paid: Readonly<Partial<Record<EssenceSource, number>>>;
  readonly attackers: Readonly<Record<string, number>>;
  readonly repelled: readonly string[];
  readonly formed: readonly HeroId[];
}

/** Une case de l'océan. */
export interface OceanCell {
  readonly x: number;
  readonly y: number;
}

/**
 * Un petit déplacement en cours (R-141) : la cellule reste à sa case jusqu'à l'arrivée. Le prix
 * est payé au départ ; on ne peut pas l'annuler.
 */
export interface CellMove {
  /** La case visée. */
  readonly x: number;
  readonly y: number;
  readonly startsAt: number;
  readonly arrivesAt: number;
}

/**
 * L'attaque annoncée (ADR 0105) : le rival qui vient, fixé à l'instant de l'annonce, la case d'où
 * part son groupe, l'heure du départ et celle de l'arrivée. Elle ne vaut que pour l'attaque prévue
 * à `arrivesAt` : si `nextRaidAt` change (bouclier, mode absent), une nouvelle annonce la remplace.
 */
export interface IncomingRaid {
  readonly rival: string;
  readonly from: OceanCell;
  readonly departsAt: number;
  readonly arrivesAt: number;
}

export type ApexTitle = ApexLineage | "none";

export interface FirstHour {
  readonly leftMs: number;
  readonly endsBy: number;
}

export interface PlayerState {
  /**
   * 23 : l’attaque annoncée (ADR 0105, champ `incoming`). 24 : les quatre bâtiments de l’ADR 0104
   * (Plasmide, Réticulum, Symbiosome, Jonctions). 25 : la raison d’un demi-tour dans les rapports
   * (ADR 0105, champ `reason` d’un rapport `turnback`). 26 : les rangs des cellules filles et leur
   * recherche au Réticulum (lot 3, champs `troopRank` et `rankResearch`). 27 : les héros, leurs
   * coffres et l’ambre (ADR 0135, champ `heroes`). 28 : l’Emballeur et l’Estomac effacés (ADR 0136 :
   * même forme, leurs niveaux à 0 et leurs chantiers rendus à la relecture d’une version plus ancienne).
   * 29 à 31 : écrites par les branches de la refonte, jamais mises en ligne, donc pas relues
   * (règle B-20). 32 : le coffre de plus des tâches du jour gardé à part (champ `bonus` des
   * héros), les trois recherches qui renforcent les héros (`ferocity`, `rampart`, `current` dans
   * `evolutions`), les espionnages dans les rapports, le héros et le niveau de la Paroi dans un
   * combat (ADR 0146). 33 : les coffres de plus déjà ouverts (champ `bonusOpened` des héros).
   */
  readonly version: typeof SAVE_VERSION;
  /**
   * Les autres humains de la saison. Donnée par le serveur avant chaque calcul et renvoyée à
   * l'appareil ; jamais sauvegardée dans la partie. Absente : l'océan n'a que des organismes
   * simulés.
   */
  readonly crowd?: Crowd;
  /** L'alliance du joueur ; `null` avant l'ouverture des alliances. */
  readonly alliance: Alliance | null;
  readonly daily: DailyRecord;
  /**
   * La sortie des eaux : quand elle s'achève, et la place obtenue à l'arrivée (0 tant qu'elle
   * est en cours). `null` tant que le joueur ne l'a pas lancée.
   */
  readonly apex: { readonly endsAt: number; readonly place: number } | null;
  /** Niveau de chaque pouvoir de la recherche militaire. */
  readonly drills: Readonly<Record<DrillId, number>>;
  /** Récolte automatique : au retour d'une récolte, les cellules repartent toutes seules. */
  readonly autoHarvest: boolean;
  readonly autoNext: string | null;
  /** Les chantiers qui attendent derrière celui en cours, dans l'ordre. */
  readonly buildQueue: readonly QueuedBuild[];
  readonly boostMs: number;
  readonly startBoostMs: number;
  /** Le journal, du plus récent au plus ancien. */
  readonly reports: readonly Report[];
  readonly contest: { readonly week: number; readonly base: number } | null;
  /** Les coffres de récompense à ouvrir, du plus ancien au plus récent. */
  readonly chests: readonly RewardChest[];
  /** Les tutos dont la récompense a été reçue cette saison, dans l’ordre (ADR 0070). */
  readonly tutorialRewards: readonly TutorialId[];
  readonly firstRaidDone: boolean;
  /** Le pigment choisi pour la cellule ; `null` : la teinte tirée de la graine (ADR 0075). */
  readonly pigment: PigmentId | null;
  readonly portrait: Portrait | null;
  readonly apexTitle: ApexTitle | null;
  /**
   * Les rivaux déjà pillés avec succès cette saison, rangés : le premier pillage réussi contre
   * un nouvel ennemi rapporte une accélération (ADR 0080). Depuis la version 19 de l'état.
   */
  readonly beatenRivals: readonly string[];
  /** Le dernier lancement, annulable pendant une minute (QV-12) ; depuis la version 20 de l'état. */
  readonly undo: UndoWindow | null;
  /**
   * La dernière fois que le joueur a été vu (un ordre, une visite) ; `null` avant la première,
   * ou dans une partie d'avant la version 21 de l'état. Rien d'autre ne le change.
   */
  readonly presence: Presence | null;
  /**
   * Les branches des 27 chemins, sans retour pour la saison : le souffle depuis la version 16 de
   * l'état, la perception depuis la 17, le corps depuis la 18.
   */
  readonly paths: PathChoices;
  /** Graine du joueur : fixe son apparence et tous ses tirages. */
  readonly seed: number;
  readonly rngState: number;
  readonly seasonStart: number;
  /** Instant jusqu'où l'état a été calculé. */
  readonly now: number;
  readonly resources: Readonly<Record<ResourceId, number>>;
  /** Niveau de chaque organite ; 0 = pas encore construit. */
  readonly organelles: Readonly<Record<OrganelleId, number>>;
  readonly construction: Construction | null;
  readonly mutations: readonly MutationId[];
  /** Mutations proposées, en attente du choix du joueur. */
  readonly mutationOffer: readonly MutationId[] | null;
  readonly counters: Readonly<Record<CounterId, number>>;
  readonly tier: number;
  /** Sert à limiter le nombre de touchers par seconde. */
  readonly tapBudgetAt: number;
  /** Graine de la goutte : la même pour tous les joueurs d'une saison. */
  readonly worldSeed: number;
  /** Numéro de place du joueur dans la goutte. */
  readonly slot: number;
  readonly energy: number;
  readonly energyAt: number;
  readonly firstHour: FirstHour | null;
  readonly sorties: readonly Sortie[];
  readonly placeReadyAt: Readonly<Record<string, number>>;
  /** Cellules filles à la maison, par type. */
  readonly troops: Readonly<Record<TroopId, number>>;
  readonly guards: Readonly<Record<TroopId, number>>;
  readonly marches: Marches;
  readonly training: Training | null;
  /** Les lots de naissances qui attendent derrière celui en cours, dans l'ordre (ADR 0096). */
  readonly trainingQueue: readonly QueuedTraining[];
  readonly splicing: Splicing | null;
  /** Quêtes du jour ; `null` tant que le joueur n'y a pas droit. */
  readonly quests: DailyQuests | null;
  /** Des cellules parties défendre un allié humain ; `null` sinon. */
  readonly escort: Escort | null;
  readonly duels: Duels;
  /** Les humains espionnés : ce que le rapport a appris, jusqu'à ce qu'il expire. */
  readonly intel: Readonly<Record<string, HumanIntel>>;
  /** Rivaux espionnés : pour chacun, l'instant où le renseignement expire. */
  readonly spiedUntil: Readonly<Record<string, number>>;
  /** Rivaux espionnés : pour chacun, le niveau des Récepteurs qui l'ont espionné. */
  readonly spyLevels: Readonly<Record<string, number>>;
  /** Sondes logées dans les Récepteurs, et instant à partir duquel la suivante se forme. */
  readonly spies: number;
  readonly spiesAt: number;
  /** Le joueur ne peut pas être attaqué avant cet instant. */
  readonly shieldUntil: number;
  /** Instant de la prochaine attaque subie ; `null` avant le palier des rivaux. */
  readonly nextRaidAt: number | null;
  /** L'attaque annoncée, son attaquant et son trajet ; `null` tant qu'aucune n'est annoncée. */
  readonly incoming: IncomingRaid | null;
  /** Instant à partir duquel le mode absent peut être repris. */
  readonly awayReadyAt: number;
  /** Bouclier de nuit : minute du jour (temps universel) où il commence, ou rien s'il n'est pas réglé. */
  readonly nightStart: number | null;
  /** Le bouclier de nuit est rompu jusqu'à cet instant : le joueur a attaqué pendant sa nuit. */
  readonly nightOffUntil: number;
  /** Instant à partir duquel l'heure de la nuit peut être changée. */
  readonly nightReadyAt: number;
  /** Niveau exprimé de chaque évolution (0 : jamais exprimée). */
  readonly evolutions: Readonly<Record<EvolutionId, number>>;
  readonly research: Research | null;
  /**
   * Le dernier rang de cellules filles acquis (1 : toujours). Depuis la version 26 de l'état ; une
   * partie d'avant garde les rangs que son palier lui avait ouverts.
   */
  readonly troopRank: number;
  /** La recherche du rang suivant, au Réticulum, si elle est en cours ; à part des évolutions. */
  readonly rankResearch: RankResearch | null;
  /** Zone de l'océan où vit le joueur : 0 = les abysses, puis de plus en plus près de la surface. */
  readonly zone: number;
  readonly place: OceanCell | null;
  /** Le déplacement en cours ; `null` sinon. */
  readonly move: CellMove | null;
  /** Ce que le joueur a déjà pris dans chaque gisement encore présent, en millionièmes d'unité. */
  readonly taken: Readonly<Record<string, number>>;
  /** Les héros, leurs coffres et l’ambre ; depuis la version 27 de l’état (ADR 0135). */
  readonly heroes: Heroes;
}
