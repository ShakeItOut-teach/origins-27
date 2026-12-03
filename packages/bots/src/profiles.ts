/**
 * Les profils du joueur au rythme humain (`simulateHuman`), et ce qu'il faut pour celui qui ne
 * vient plus à la fin de la saison (R-139).
 */
import { advance, ranking, totalPower } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, SEASON_DAYS } from "@o27/data";

const DAY_MS = 86_400_000;

/** Le rythme d'un joueur : ce que `simulateHuman` reçoit, sans la graine ni la place. */
export interface HumanProfile {
  readonly days: number;
  readonly sessionsPerDay: number;
  readonly sessionMinutes: number;
  readonly raidsPerDay: number;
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
export function sessionsOn(options: HumanProfile, day: number): number {
  return day <= (options.lastDay ?? options.days) ? options.sessionsPerDay : 0;
}

/** La partie avancée seule jusqu'à la fermeture, où elle ne bouge plus : sa puissance, son rang. */
export function closingAt(state: PlayerState, seasonStart: number): Closing {
  const frozen = advance(state, seasonStart + SEASON_DAYS * DAY_MS).state;
  const board = frozen.tier >= BALANCE.ranking.tier ? ranking(frozen, "power") : null;
  return { power: totalPower(frozen), rank: board?.mine.rank ?? 0 };
}
