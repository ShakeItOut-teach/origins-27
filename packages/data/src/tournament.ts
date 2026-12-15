/**
 * Le tournoi des APEX (ADR 0111) : ce que valent l'APEX et son héros comme unités, et l'entrée
 * des organismes simulés. Le seuil des 50 humains est du propriétaire (décision 9) ; les autres
 * chiffres sont provisoires : l'agent `equilibrage` les règle avec les robots (plan, lot BP-05)
 * et note chaque changement dans docs/equilibrage/journal.md.
 */
import { z } from "zod";
import { TROOP_IDS } from "./ids";
import type { ApexLineage, GeneFamily } from "./ids";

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
  /**
   * Le héros (le compagnon) comme unité : sa force vient des gènes qu'on lui a partagés et du
   * Symbiosome qui l'accueille, puis se répartit selon sa forme (jeune, ou la famille qu'il a le
   * plus reçue). Toutes les formes ont le même total.
   */
  hero: z.strictObject({
    perGene: z.number().int().min(0).max(10_000),
    perSymbiosomeLevel: z.number().int().min(0).max(10_000),
    forms: z
      .strictObject({
        young: SplitSchema,
        metabolism: SplitSchema,
        predation: SplitSchema,
        mobility: SplitSchema,
        resilience: SplitSchema,
      } satisfies Record<GeneFamily | "young", unknown>)
      .refine(sameTotal, { message: "toutes les formes ont le même total" }),
  }),
  /**
   * Les organismes simulés sortis des eaux jouent tant que le monde a moins de `belowHumans`
   * joueurs humains (décision du propriétaire, ADR 0111, décision 9). Leur armée : des cellules
   * d'une seule sorte, sans branche, autant que leur garde au dernier jour le permet
   * (`armyPercent` de la garde) ; leur unité APEX : `unitPercent` de leur attaque et de leur garde.
   */
  simulated: z.strictObject({
    belowHumans: z.number().int().min(1).max(500),
    troop: z.enum(TROOP_IDS),
    armyPercent: z.number().int().min(1).max(1000),
    unitPercent: z.number().int().min(0).max(1000),
  }),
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
  hero: {
    perGene: 60,
    perSymbiosomeLevel: 10,
    forms: {
      young: { attackPercent: 50, defensePercent: 50 },
      metabolism: { attackPercent: 50, defensePercent: 50 },
      predation: { attackPercent: 75, defensePercent: 25 },
      mobility: { attackPercent: 60, defensePercent: 40 },
      resilience: { attackPercent: 25, defensePercent: 75 },
    },
  },
  simulated: { belowHumans: 50, troop: "hunter", armyPercent: 100, unitPercent: 25 },
});
