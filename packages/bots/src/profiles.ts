/** Les profils du joueur au rythme humain (`simulateHuman`). */

/** Le rythme d'un joueur : ce que `simulateHuman` reçoit, sans la graine ni la place. */
export interface HumanProfile {
  readonly days: number;
  /** Connexions par jour, réparties sur seize heures de veille. */
  readonly sessionsPerDay: number;
  /** Durée d'une connexion, en minutes. */
  readonly sessionMinutes: number;
  /** Attaques envoyées contre des rivaux, par jour au plus. */
  readonly raidsPerDay: number;
}

/** Le profil demandé par le propriétaire : dix connexions par jour, pillage moyen, jeu bien compris. */
export const HUMAN_TEN_A_DAY: HumanProfile = {
  days: 27,
  sessionsPerDay: 10,
  sessionMinutes: 5,
  raidsPerDay: 2,
};
