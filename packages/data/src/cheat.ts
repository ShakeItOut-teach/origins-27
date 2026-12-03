/**
 * La lutte contre la triche (tâche R-142, ADR 0054). Le jeu garde une marque brouillée de
 * l'adresse IP de chaque visite, pour repérer deux cellules venues de la même adresse. Le
 * propriétaire a décidé de la garder 30 jours (ADR 0054, section 5) : le schéma refuse plus.
 */
import { z } from "zod";

export const CheatSchema = z.strictObject({
  /** Combien de jours une marque est gardée avant d'être effacée. */
  markDays: z.number().int().min(1).max(30),
});
export type CheatRules = z.infer<typeof CheatSchema>;

export const CHEAT: CheatRules = CheatSchema.parse({ markDays: 30 });
