// Les combats et leurs traces : le journal, le détail d'un combat, les sorties armées
// (chasse, attaque, renfort), les garde-fous entre humains et l'espionnage.
import type {
  EssenceSource,
  HeroId,
  PreyKind,
  ReportKind,
  ResourceId,
  TroopId,
  TurnbackReason,
} from "@o27/data";

/** Une ligne du journal : ce qui est arrivé, à qui, et ce que cela a rapporté ou coûté. */
export interface Report {
  readonly at: number;
  readonly kind: ReportKind;
  /** Victoire, attaque repoussée, récolte rentrée : vrai. Défaite, pillage subi, famine : faux. */
  readonly won: boolean;
  /** L'identifiant du rival, de la proie, du lieu ou de l'événement ; vide pour une famine. */
  readonly who: string;
  /** Ce qui a été gagné (attaque, chasse, récolte) ou pris (défense perdue), en millionièmes d'unité. */
  readonly sugar: number;
  readonly bricks: number;
  readonly proteins: number;
  /** Butin perdu parce que la réserve était pleine. */
  readonly lost: number;
  /** Cellules filles perdues. */
  readonly troops: number;
  readonly battle?: Battle;
  /** Un demi-tour seulement : pourquoi le rival annoncé n’est pas venu (ADR 0105). */
  readonly reason?: TurnbackReason;
  /**
   * Un espionnage réussi seulement : ce que la sonde a vu (ADR 0146). Absent d'un espionnage
   * déjoué, où la sonde est perdue sans rien voir.
   */
  readonly spy?: SpySeen;
  readonly trained?: HeroTraining;
  readonly essences?: EssenceGain;
}

export interface EssenceGain {
  readonly hero: HeroId | null;
  readonly gains: Readonly<Partial<Record<EssenceSource, number>>>;
  readonly waiting: number;
}

export interface FightNews {
  readonly trained?: HeroTraining;
  readonly essences?: EssenceGain;
  readonly friend?: true;
}

export interface RaidNews extends FightNews {
  readonly newFoe?: true;
  readonly avenges?: number;
  readonly foe?: string;
}

export interface HeroTraining {
  readonly hero: HeroId;
  readonly experience: number;
  readonly level: number;
  readonly from: number;
}

/**
 * Ce qu'une sonde a vu, figé à l'instant de l'espionnage (ADR 0146). Chaque champ absent veut dire
 * « pas vu » : le niveau de l'espion ne le révélait pas, ou l'écran ne le montre pas pour un
 * organisme simulé (seule sa garde dépend de l'espionnage).
 */
export interface SpySeen {
  /** Le niveau d'espion qui a mené l'espionnage : il fixe ce qui est révélé (`spyReveal`). */
  readonly level: number;
  /** Sa garde (un organisme simulé) ou sa défense (un humain), exacte. */
  readonly defense?: number;
  /** Le total de ses ressources, en millionièmes d'unité. */
  readonly total?: number;
  /** Ce qu'une attaque peut emporter, en millionièmes d'unité. */
  readonly loot?: { readonly sugar: number; readonly bricks: number; readonly proteins: number };
  /** Ses cellules filles à la maison : bornes basse et haute. */
  readonly cells?: { readonly low: number; readonly high: number };
  /** Ses cellules filles exactes, par sorte. */
  readonly troops?: Readonly<Record<TroopId, number>>;
  /** La fin de sa protection ; 0 s'il n'était pas protégé. */
  readonly shieldUntil?: number;
}

/** Une sorte de cellule fille engagée dans un combat. */
export interface BattleTroop {
  readonly troop: TroopId;
  readonly count: number;
  /** Ce que vaut une cellule : son attaque (ou sa défense), double si elle est du bon type. */
  readonly each: number;
  /** Du bon type contre la cible : sa force est multipliée. */
  readonly strong: boolean;
  readonly lost: number;
}

/**
 * Ce qui s'ajoute (ou se retranche) à la force d'un camp, en plus de ses cellules :
 * garde d'un organisme, anoxie, bonus d'attaque ou de défense, bulle touchée, Paroi, renforts.
 */
export type BattleLineKey =
  | "guard"
  | "weakened"
  | "attackBonus"
  | "strike"
  | "rivalAttack"
  | "wall"
  | "defenseBonus"
  | "reinforcements";

export interface BattleLine {
  readonly key: BattleLineKey;
  /** Ce que la ligne ajoute à la force du camp (négatif quand elle l'affaiblit). */
  readonly value: number;
  /** Le pourcentage qui l'explique, quand il y en a un (bonus, bulle, anoxie) ; sinon 0. */
  readonly percent: number;
  /** Pour les renforts d'un allié humain : le nom de son espèce. */
  readonly name?: string;
  /**
   * Pour la ligne « wall » : le niveau de la Paroi au moment du combat (0 : la membrane seule).
   * Absent des rapports d'avant l'ADR 0146 : inconnu.
   */
  readonly level?: number;
  readonly lost?: number;
  readonly hundredths?: number;
}

/**
 * Le héros qui menait l'attaque ou gardait la cellule (ADR 0135, ADR 0146) : qui, à quel niveau,
 * et ce qu'il a apporté. Son apport est déjà compté dans le bonus d'attaque ou de défense du
 * camp : ce n'est pas une ligne de plus, il ne change pas la force du camp.
 */
export interface BattleHero {
  readonly hero: HeroId;
  readonly level: number;
  readonly stars: number;
  /** Ce que ce héros ajoutait à l'attaque (ou à la défense) du camp, en points de pour cent. */
  readonly percent: number;
  readonly hundredths?: number;
}

export interface BattleSide {
  readonly troops: readonly BattleTroop[];
  readonly lines: readonly BattleLine[];
  /** La force du camp : somme de ses cellules et de ses lignes. */
  readonly total: number;
  readonly lossPercent: number | null;
  readonly hero?: BattleHero;
  readonly noHero?: true;
}

export type BattleLead = Pick<BattleSide, "hero" | "noHero">;

/** Le détail d'un combat, pour la page du rapport : qui avait quoi, et pourquoi l'un l'a emporté. */
export interface Battle {
  /** Le joueur était l'attaquant, ou le défenseur. */
  readonly mine: "attacker" | "defender";
  readonly attacker: BattleSide;
  readonly defender: BattleSide;
  readonly attackerWon: boolean;
  /** Le tempérament de la cible (les cellules du bon type comptent double) ; `null` en défense. */
  readonly kind: PreyKind | null;
  /**
   * La case de l'autre camp dans l'océan à l'instant du combat, figée : là où était l'attaquant
   * (en défense) ou la cible (en attaque). Il a pu bouger depuis ; le rapport garde cet endroit.
   * Absente des rapports d'avant (ADR 0063) et des combats de la goutte, avant l'océan.
   */
  readonly foeAt?: { readonly x: number; readonly y: number };
}

export interface Hunt {
  readonly type: "hunt";
  /** La proie visée (sa case dans le monde, précédée de « h: »). */
  readonly prey: string;
  readonly kind: PreyKind;
  readonly power: number;
  /** Protéines promises en cas de victoire, en millionièmes d'unité. */
  readonly proteins: number;
  readonly energy: number;
  readonly restMs: number;
  readonly party: Readonly<Record<TroopId, number>>;
  readonly startedAt: number;
  /** Le groupe atteint la proie : le joueur peut la toucher jusqu'à `resolveAt`. */
  readonly arrivesAt: number;
  /**
   * Le combat se règle à cet instant : la force du groupe, doublée si le joueur a touché,
   * contre celle de la proie.
   */
  readonly resolveAt: number;
  readonly returnsAt: number;
  /** `null` tant que le combat n'a pas eu lieu. */
  readonly outcome: {
    readonly won: boolean;
    readonly struck: boolean;
    readonly losses: Readonly<Record<TroopId, number>>;
  } | null;
  /** Rappelée avant d'atteindre la proie. */
  readonly cancelled: boolean;
  readonly leader?: HeroId;
  readonly march?: number;
  readonly hero?: BattleHero;
}

/** Une attaque contre un rival : comme une chasse, mais le butin se prend chez lui. */
export interface Raid {
  readonly type: "raid";
  /** Le rival visé (sa place dans la goutte, précédée de « r: »). */
  readonly rival: string;
  readonly kind: PreyKind;
  /** Sa garde au moment du départ. */
  readonly power: number;
  /** Ce qu'il y avait à prendre au départ, en millionièmes d'unité. */
  readonly sugar: number;
  readonly bricks: number;
  readonly proteins: number;
  readonly energy: number;
  readonly restMs: number;
  readonly party: Readonly<Record<TroopId, number>>;
  readonly startedAt: number;
  readonly arrivesAt: number;
  readonly resolveAt: number;
  readonly returnsAt: number;
  readonly outcome: {
    readonly won: boolean;
    readonly struck: boolean;
    readonly losses: Readonly<Record<TroopId, number>>;
    /** Le détail du combat, pour le rapport ; absent d'une attaque partie avant les rapports détaillés. */
    readonly battle?: Battle;
  } | null;
  readonly cancelled: boolean;
  /**
   * Une attaque contre un autre humain : sa place dans l'océan. Le combat a lieu chez le
   * serveur, qui lit les deux parties ; le moteur attend son résultat.
   */
  readonly versus?: number;
  /** Contre un humain : le joueur a attrapé la bulle pendant la fenêtre du combat. */
  readonly struck?: boolean;
  /**
   * Contre un organisme simulé : le héros offensif au départ, celui dont le bonus a compté dans
   * la garde fixée à ce moment (ADR 0146). Absent sans héros, ou d'une attaque partie avant.
   */
  readonly hero?: BattleHero;
  /**
   * Contre un organisme simulé : le bonus d'attaque du joueur au départ, en pour cent, celui qui a
   * fixé la garde (version 33). Absent d'une attaque partie avant : le rapport lit le bonus courant.
   */
  readonly attackPercent?: number;
  readonly leader?: HeroId;
  readonly march?: number;
  readonly avenges?: number;
  readonly foe?: string;
  readonly friend?: true;
}

/** Des cellules filles parties défendre un allié humain attaqué. */
export interface Escort {
  /** Le numéro de l'attaque dans la file du serveur. */
  readonly attack: string;
  /** La place de l'allié dans l'océan. */
  readonly slot: number;
  readonly party: Readonly<Record<TroopId, number>>;
  readonly startedAt: number;
  /** Elles comptent dans la défense si elles arrivent avant le combat. */
  readonly arrivesAt: number;
  /** Fixé par le serveur après le combat ; `null` tant qu'il n'a pas eu lieu. */
  readonly returnsAt: number | null;
  readonly losses: Readonly<Record<TroopId, number>>;
  readonly battle?: Battle;
  /** L'allié a tenu. */
  readonly held: boolean;
}

/** Les combats entre humains du joueur : pour les garde-fous. */
export interface Duels {
  /** Le jour de saison des compteurs `targets`. */
  readonly day: number;
  /** Attaques envoyées ce jour-là, par place visée. */
  readonly targets: Readonly<Record<string, number>>;
  readonly guarded: Readonly<Record<string, number>>;
  /** La semaine de saison du compteur `lost` (1 = la première). */
  readonly week: number;
  /** Ce que d'autres humains lui ont pris cette semaine, en millionièmes d'unité. */
  readonly lost: Readonly<Record<ResourceId, number>>;
}

/** Ce que l'espionnage d'un humain a appris : une photo de sa partie, au niveau du rapport. */
export interface HumanIntel {
  readonly at: number;
  readonly level: number;
  /** Le total de ses ressources, en millionièmes d'unité. */
  readonly total: number;
  /** Ce qu'une attaque peut emporter (protéines : la part prenable), en millionièmes. */
  readonly sugar: number;
  readonly bricks: number;
  readonly proteins: number;
  /** Sa défense ; 0 si le niveau ne la révèle pas. */
  readonly defense: number;
  /** Ses cellules à la maison : bornes basse et haute (égales au plus haut niveau). */
  readonly troopsLow: number;
  readonly troopsHigh: number;
  /** Au plus haut niveau : ses cellules exactes, par type, et la fin de sa protection. */
  readonly troops: Readonly<Record<TroopId, number>> | null;
  readonly shieldUntil: number;
}
