/**
 * Les profils du joueur au rythme humain (`simulateHuman`), et ce qu'il faut pour celui qui ne
 * vient plus à la fin de la saison (R-139).
 */
import { advance, openTier, ranking, seasonEndsAt, totalPower } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { elementTier } from "@o27/data";

/** Le rythme d'un joueur : ce que `simulateHuman` reçoit, sans la graine ni la place. */
export interface HumanProfile {
  readonly days: number;
  /** Connexions par jour, réparties sur seize heures de veille. */
  readonly sessionsPerDay: number;
  /** Durée d'une connexion, en minutes. */
  readonly sessionMinutes: number;
  /** Attaques envoyées contre des rivaux, par jour au plus. */
  readonly raidsPerDay: number;
  /**
   * Le dernier jour où il se connecte ; ensuite il ne revient plus, et sa partie avance seule
   * jusqu'à la fermeture (le profil « absent », R-139). Par défaut, le dernier jour simulé.
   */
  readonly lastDay?: number;
  readonly firstDay?: number;
  readonly firstVisitMinutes?: number;
  readonly dailyLeviathan?: boolean;
}

/** La partie figée à la fermeture : sa puissance et son rang. */
export interface Closing {
  readonly power: number;
  readonly rank: number;
}

/** Le profil demandé par le propriétaire : dix connexions par jour, pillage moyen, jeu bien compris. */
export const HUMAN_TEN_A_DAY: HumanProfile = {
  days: 27,
  sessionsPerDay: 10,
  sessionMinutes: 5,
  raidsPerDay: 2,
};

/** Le même joueur, qui ne vient plus les trois derniers jours de la saison (R-139). */
export const HUMAN_ABSENT: HumanProfile = {
  ...HUMAN_TEN_A_DAY,
  lastDay: HUMAN_TEN_A_DAY.days - 3,
};

/** Le joueur arrivé en retard : il vient comme l'assidu, à partir du jour 18 et jusqu'à la fin de la saison. */
export const HUMAN_LATE: HumanProfile = {
  ...HUMAN_TEN_A_DAY,
  firstDay: 18,
};

/** Les connexions d'un jour : aucune avant son premier jour ni après son dernier. */
export function sessionsOn(profile: HumanProfile, day: number): number {
  const playing = day >= (profile.firstDay ?? 1) && day <= (profile.lastDay ?? profile.days);
  return playing ? profile.sessionsPerDay : 0;
}

/** Le jour où il découvre le jeu : ses connexions y sont trois fois plus longues. */
export function discoveryDay(profile: HumanProfile): number {
  return profile.firstDay ?? 1;
}

export function bornAt(profile: HumanProfile, firstMorning: number): number {
  return firstMorning + (discoveryDay(profile) - 1) * 86_400_000;
}

export function visitMinutes(profile: HumanProfile, day: number, session: number): number {
  const discovering = day === discoveryDay(profile);
  const usual = profile.sessionMinutes * (discovering ? 3 : 1);
  return discovering && session === 0 ? (profile.firstVisitMinutes ?? usual) : usual;
}

/** La partie avancée seule jusqu'à la fermeture, où elle ne bouge plus : sa puissance, son rang. */
export function closingAt(state: PlayerState): Closing {
  const frozen = advance(state, seasonEndsAt(state)).state;
  const board = openTier(frozen) >= elementTier("ranking") ? ranking(frozen, "power") : null;
  return { power: totalPower(frozen), rank: board?.mine.rank ?? 0 };
}
