/**
 * Le tournoi des APEX (ADR 0111) : ce que valent l'APEX et son héros comme unités, et l'entrée
 * des organismes simulés. Le seuil des 50 humains est du propriétaire (décision 9) ; les autres
 * chiffres sont réglés avec les robots (plan, lot BP-05 ; journal d'équilibrage du 15/12/2026) :
 * cibles dans packages/bots/src/tournoi.test.ts.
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

/** La part d'une lignée : jusqu'à dix fois la puissance de la cellule, en attaque ou en défense. */
const lineagePercent = z.number().int().min(0).max(1000);
const LineageSplitSchema = z.strictObject({
  attackPercent: lineagePercent,
  defensePercent: lineagePercent,
});
type LineageSplit = z.infer<typeof LineageSplitSchema>;

/**
 * Toutes les lignées ont la même valeur, la défense comptant `defenseWeightPercent` / 100 fois
 * l'attaque : aucune n'est meilleure, elles diffèrent.
 */
function sameValue(
  splits: Readonly<Record<string, LineageSplit>>,
  defenseWeightPercent: number,
): boolean {
  const values = Object.values(splits).map(
    (split) => split.attackPercent * 100 + split.defensePercent * defenseWeightPercent,
  );
  return values.every((value) => value === values[0]);
}

export const TournamentSchema = z
  .strictObject({
    /**
     * Ce que vaut un point de défense d'une lignée, en points d'attaque, en centièmes. Mesuré : à
     * l'APEX, une armée frappe environ trois fois plus fort qu'elle ne tient (de 2,5 fois pour le
     * joueur paisible à 3,8 fois pour le grand pilleur, journal du 19/12/2026) ; la défense est
     * rare, elle vaut plus. À valeur égale, la meilleure lignée change d'une armée à l'autre.
     */
    defenseWeightPercent: z.number().int().min(100).max(1000),
    /**
     * L'unité APEX : une part de la puissance de la cellule, en attaque et en défense, selon la
     * lignée. Le Tyrannosaure frappe, l'Ankylosaure tient ; toutes ont la même valeur.
     */
    lineages: z.strictObject({
      tyrannosaur: LineageSplitSchema,
      dromaeosaur: LineageSplitSchema,
      brachiosaur: LineageSplitSchema,
      triceratops: LineageSplitSchema,
      ankylosaur: LineageSplitSchema,
      stegosaur: LineageSplitSchema,
      parasaurolophus: LineageSplitSchema,
      pterosaur: LineageSplitSchema,
      earlyBird: LineageSplitSchema,
    } satisfies Record<ApexLineage, unknown>),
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
  })
  .refine((tournament) => sameValue(tournament.lineages, tournament.defenseWeightPercent), {
    message: "toutes les lignées ont la même valeur",
    path: ["lineages"],
  });
export type Tournament = z.infer<typeof TournamentSchema>;

export const TOURNAMENT: Tournament = TournamentSchema.parse({
  defenseWeightPercent: 300,
  // Valeur de chacune : attaque + 3 × défense = 230.
  lineages: {
    tyrannosaur: { attackPercent: 176, defensePercent: 18 },
    dromaeosaur: { attackPercent: 146, defensePercent: 28 },
    brachiosaur: { attackPercent: 80, defensePercent: 50 },
    triceratops: { attackPercent: 122, defensePercent: 36 },
    // 50/60 avant la courbe des évolutions : avec elle, l’armée du grand pilleur faisait gagner
    // l’ankylosaure contre toutes les autres lignées dans six mondes sur huit (ADR 0145).
    ankylosaur: { attackPercent: 62, defensePercent: 56 },
    stegosaur: { attackPercent: 80, defensePercent: 50 },
    parasaurolophus: { attackPercent: 98, defensePercent: 44 },
    pterosaur: { attackPercent: 110, defensePercent: 40 },
    earlyBird: { attackPercent: 140, defensePercent: 30 },
  },
  hero: {
    perGene: 700,
    perSymbiosomeLevel: 100,
    forms: {
      young: { attackPercent: 50, defensePercent: 50 },
      metabolism: { attackPercent: 50, defensePercent: 50 },
      predation: { attackPercent: 75, defensePercent: 25 },
      mobility: { attackPercent: 60, defensePercent: 40 },
      resilience: { attackPercent: 25, defensePercent: 75 },
    },
  },
  simulated: { belowHumans: 50, troop: "hunter", armyPercent: 400, unitPercent: 25 },
});
