/**
 * La clôture de la saison (R-139, étape A ; spécification fin de saison, partie 4.3) : à la
 * fermeture, chaque partie est figée par lots, dans la fonction du serveur.
 *
 * Le délai d'effacement est une décision du propriétaire (ADR 0027, question 16 : « oui » à
 * l'effacement 30 jours après la fin). Les autres chiffres sont une proposition technique, pas
 * une décision de lui : un lot assez petit pour ne pas retarder la réponse d'un joueur, assez
 * d'essais pour passer une panne passagère, une réservation plus longue qu'un lot.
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
});
export type SeasonClosing = z.infer<typeof SeasonClosingSchema>;

export const SEASON_CLOSING: SeasonClosing = SeasonClosingSchema.parse({
  batch: 10,
  attempts: 3,
  reserveSeconds: 60,
  keepDays: 30,
  purgeBatch: 500,
  purgeEveryMinutes: 60,
});
