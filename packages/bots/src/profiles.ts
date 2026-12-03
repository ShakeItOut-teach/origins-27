/**
 * Les profils du joueur au rythme humain (`simulateHuman`), et ce qu'il faut pour celui qui ne
 * vient plus à la fin de la saison (R-139).
 */
import { advance, ranking, seasonEndsAt, totalPower } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";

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

/** Les connexions d'un jour : aucune après son dernier jour. */
export function sessionsOn(profile: HumanProfile, day: number): number {
  return day <= (profile.lastDay ?? profile.days) ? profile.sessionsPerDay : 0;
}

/** La partie avancée seule jusqu'à la fermeture, où elle ne bouge plus : sa puissance, son rang. */
export function closingAt(state: PlayerState): Closing {
  const frozen = advance(state, seasonEndsAt(state)).state;
  const board = frozen.tier >= BALANCE.ranking.tier ? ranking(frozen, "power") : null;
  return { power: totalPower(frozen), rank: board?.mine.rank ?? 0 };
}
