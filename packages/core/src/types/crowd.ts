// Les autres humains de la saison, tels que le serveur les donne au moteur.
import type { ApexLineage, BannerId, GeneFamily, RankingId } from "@o27/data";

/**
 * La vitrine d'un humain : ce que les autres joueurs de la saison voient de lui. Rien de plus :
 * ni compte, ni ressources, ni troupes.
 */
export interface HumanCard {
  /** Sa place dans l'océan. */
  readonly slot: number;
  /** Le nom de son espèce. */
  readonly name: string;
  readonly hue: number;
  readonly tier: number;
  readonly zone: number;
  /** Ses scores dans les cinq classements, à sa dernière visite. */
  readonly scores: Readonly<Record<RankingId, number>>;
  /** Sa progression au concours de la semaine `week` (0 : il n'y participe pas). */
  readonly week: number;
  readonly contest: number;
  /** L'instant de sa dernière visite. */
  readonly seenAt: number;
  /** Sa famille de gènes la plus travaillée ; `null` tant qu'il n'a aucun gène. */
  readonly family: GeneFamily | null;
  /** Sa bannière ; `null` avant l'ouverture des alliances. */
  readonly banner: BannerId | null;
  /** Ce qu'il a versé à son alliance (ses points d'alliance). */
  readonly given: number;
  /** Il est à l'abri des attaques jusqu'à cet instant (bouclier, mode absent, nuit) ; 0 sinon. */
  readonly shield: number;
  /**
   * Sa case propre, s'il s'est déplacé dans sa zone (R-141). Absente : la case de sa place,
   * comme avant ; un ancien appareil le dessine là, sans erreur.
   */
  readonly x?: number;
  readonly y?: number;
  /**
   * Sorti des eaux (BP-04) : sa lignée, l'instant où il a pris pied sur la terre ferme, et sa
   * place à l'arrivée. Absent tant qu'il n'y est pas ; un ancien appareil l'ignore.
   */
  readonly apex?: HumanApex;
}

/** Un APEX, tel que les autres le voient : de quoi l'inscrire au journal du serveur. */
export interface HumanApex {
  readonly lineage: ApexLineage;
  readonly at: number;
  readonly place: number;
}

/** Les autres humains de la saison, tels que le serveur les connaît. */
export interface Crowd {
  readonly cards: readonly HumanCard[];
  /**
   * Ce que les humains ont pris dans chaque gisement (le joueur compris), en millionièmes
   * d'unité. Absent : personne n'a rien pris.
   */
  readonly taken?: Readonly<Record<string, number>>;
  /** Chefs, guerres et voix des bannières ; absente : aucun chef, aucune guerre. */
  readonly politics?: Politics;
  /**
   * Le Hall of Fame des saisons passées (ADR 0111), la dernière saison en tête. Absent : le
   * serveur ne l'a pas lu ; un appareil d'avant l'ignore.
   */
  readonly hallOfFame?: readonly HallOfFameLine[];
}

/**
 * Une ligne du Hall of Fame : un monde d'une saison passée, sa bannière gagnante avec ses APEX
 * humains les mieux classés, et son meilleur APEX. Sans identifiant, place ni instant d'un joueur.
 */
export interface HallOfFameLine {
  /** Le début de la saison, en millisecondes. */
  readonly seasonStart: number;
  readonly world: number;
  /** La bannière qui a gagné ce monde ; `null` : aucune alliance n'avait d'APEX. */
  readonly winner: {
    readonly banner: BannerId;
    readonly points: number;
    /** Tous ses APEX humains ; `members` n'en montre que les mieux classés. */
    readonly apexes: number;
    readonly members: readonly FameApex[];
  } | null;
  /** Le meilleur APEX humain du monde ; `null` : aucun APEX humain. */
  readonly champion: FameApex | null;
}

/** La politique des bannières, telle que le serveur la connaît. */
export interface Politics {
  /** Le chef de chaque bannière (sa place), quand il y en a un. */
  readonly leaders: Readonly<Partial<Record<BannerId, number>>>;
  /** Les guerres déclarées : la bannière qui déclare, puis celle qui est visée. */
  readonly wars: readonly (readonly [BannerId, BannerId])[];
  /** Les voix reçues par chaque candidat (sa place), bannière par bannière. */
  readonly votes: Readonly<Partial<Record<BannerId, Readonly<Record<string, number>>>>>;
}

/** Un APEX humain au Hall of Fame. */
export interface FameApex {
  readonly name: string;
  readonly lineage: ApexLineage;
  readonly banner: BannerId | null;
  readonly points: number;
  /** Ses rencontres gagnées. */
  readonly won: number;
  /** Son rang au tournoi de son monde, organismes simulés compris. */
  readonly rank: number;
}
