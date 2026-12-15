/**
 * Le tournoi des APEX (ADR 0111) : ce que valent l'APEX et son héros comme unités, et l'entrée
 * des organismes simulés. Tous ces chiffres sont provisoires : l'agent `equilibrage` les règle
 * avec les robots (plan, lot BP-05) et note chaque changement dans docs/equilibrage/journal.md.
 */
import { z } from "zod";
import type { ApexLineage } from "./ids";

const percent = z.number().int().min(0).max(100);

/** La part de la force d'une unité qui va à l'attaque, et celle qui va à la défense. */
const SplitSchema = z.strictObject({ attackPercent: percent, defensePercent: percent });
type Split = z.infer<typeof SplitSchema>;

/** Toutes les parts d'une table ont la même somme : aucune n'est meilleure, elles diffèrent. */
function sameTotal(splits: Readonly<Record<string, Split>>): boolean {
  const totals = Object.values(splits).map((split) => split.attackPercent + split.defensePercent);
  return totals.every((total) => total === totals[0]);
}

export const TournamentSchema = z.strictObject({
  /**
   * L'unité APEX : une part de la puissance de la cellule, en attaque et en défense, selon la
   * lignée. Le Tyrannosaure frappe, l'Ankylosaure tient ; toutes ont le même total.
   */
  lineages: z
    .strictObject({
      tyrannosaur: SplitSchema,
      dromaeosaur: SplitSchema,
      brachiosaur: SplitSchema,
      triceratops: SplitSchema,
      ankylosaur: SplitSchema,
      stegosaur: SplitSchema,
      parasaurolophus: SplitSchema,
      pterosaur: SplitSchema,
      earlyBird: SplitSchema,
    } satisfies Record<ApexLineage, unknown>)
    .refine(sameTotal, { message: "toutes les lignées ont le même total" }),
});
export type Tournament = z.infer<typeof TournamentSchema>;

export const TOURNAMENT: Tournament = TournamentSchema.parse({
  lineages: {
    tyrannosaur: { attackPercent: 30, defensePercent: 10 },
    dromaeosaur: { attackPercent: 25, defensePercent: 15 },
    brachiosaur: { attackPercent: 15, defensePercent: 25 },
    triceratops: { attackPercent: 22, defensePercent: 18 },
    ankylosaur: { attackPercent: 10, defensePercent: 30 },
    stegosaur: { attackPercent: 15, defensePercent: 25 },
    parasaurolophus: { attackPercent: 18, defensePercent: 22 },
    pterosaur: { attackPercent: 20, defensePercent: 20 },
    earlyBird: { attackPercent: 25, defensePercent: 15 },
  },
});
