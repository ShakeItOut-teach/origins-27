/**
 * La clôture de la saison (R-139, étape A ; spécification fin de saison, partie 4.3) : à la
 * fermeture, chaque partie est figée par lots, dans la fonction du serveur.
 *
 * Le délai d'effacement est une décision du propriétaire (ADR 0027, question 16 : « oui » à
 * l'effacement 30 jours après la fin) ; les trois places du podium des joueurs (or, argent et
 * bronze) viennent de l'ADR 0031. Les trois bannières sont une proposition de la
 * spécification (partie 7). Les autres chiffres sont une proposition technique, pas une décision
 * de lui : un lot assez petit pour ne pas retarder la réponse d'un joueur, assez d'essais pour
 * passer une panne passagère, une réservation plus longue qu'un lot, un podium redemandé chaque
 * minute pendant qu'il se compte (sous la limite de débit du chemin `podium`), une attente qui
 * double après chaque panne jusqu'à dix minutes, et une demi-minute pour étaler les joueurs.
 */
import { z } from "zod";

export const SeasonClosingSchema = z.strictObject({
  /** Parties figées par lot : chaque requête après la fermeture en fige au plus autant. */
  batch: z.number().int().min(1).max(100),
  /** Une partie prise autant de fois sans être figée est mise de côté (règle B-28). */
  attempts: z.number().int().min(1).max(100),
  /** Combien de temps une partie prise est réservée à ce lot, en secondes. */
  reserveSeconds: z.number().int().min(1).max(3600),
  /** Les parties figées d'une saison sont effacées autant de jours après sa fin. */
  keepDays: z.number().int().min(1).max(365),
  /** Lignes effacées au plus par appel. */
  purgeBatch: z.number().int().min(1).max(10_000),
  /** Une instance du serveur lance l'effacement au plus une fois par période, en minutes. */
  purgeEveryMinutes: z.number().int().min(1).max(1440),
  /** Les premiers joueurs de la saison sur le podium. */
  podiumPlayers: z.number().int().min(1).max(10),
  /** Les premières bannières de la saison sur le podium. */
  podiumBanners: z.number().int().min(1).max(10),
  /** Mondes que le podium passe au plus par requête, une fois comptés (partie 4.3, point 6). */
  advanceWorlds: z.number().int().min(1).max(100),
  /** Rangs de la saison numérotés au plus par requête (partie 4.3, point 7). */
  rankBatch: z.number().int().min(1).max(1000),
  /** Tant que le podium se compte, l'écran de fermeture le redemande à cet intervalle, en secondes. */
  podiumPollSeconds: z.number().int().min(10).max(3600),
  /** Après une panne, l'attente double à chaque échec, jusqu'à ce plafond, en secondes. */
  podiumRetryMaxSeconds: z.number().int().min(10).max(3600),
  /** Chaque joueur ajoute à l'attente son décalage, de 0 à ce nombre de secondes, tiré de sa graine. */
  podiumSpreadSeconds: z.number().int().min(0).max(300),
});
export type SeasonClosing = z.infer<typeof SeasonClosingSchema>;

export const SEASON_CLOSING: SeasonClosing = SeasonClosingSchema.parse({
  batch: 10,
  attempts: 3,
  reserveSeconds: 60,
  keepDays: 30,
  purgeBatch: 500,
  purgeEveryMinutes: 60,
  podiumPlayers: 3,
  podiumBanners: 3,
  advanceWorlds: 5,
  rankBatch: 100,
  podiumPollSeconds: 60,
  podiumRetryMaxSeconds: 600,
  podiumSpreadSeconds: 30,
});
