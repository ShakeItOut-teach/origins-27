import { z } from "zod/mini";
import { TROOP_IDS } from "./ids";
import type { HeroRole } from "./heroes";
import type { ApexLineage } from "./ids";

const percent = z.int().check(z.gte(0), z.lte(100));

/** La part de la force d'une unité qui va à l'attaque, et celle qui va à la défense. */
const SplitSchema = z.strictObject({ attackPercent: percent, defensePercent: percent });
type Split = z.infer<typeof SplitSchema>;

/** Toutes les parts d'une table ont la même somme : aucune n'est meilleure, elles diffèrent. */
function sameTotal(splits: Readonly<Record<string, Split>>): boolean {
  const totals = Object.values(splits).map((split) => split.attackPercent + split.defensePercent);
  return totals.every((total) => total === totals[0]);
}

/** La part d'une lignée : jusqu'à dix fois la puissance de la cellule, en attaque ou en défense. */
const lineagePercent = z.int().check(z.gte(0), z.lte(1000));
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
    defenseWeightPercent: z.int().check(z.gte(100), z.lte(1000)),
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
    hero: z.strictObject({
      armyPpmPerPowerTenth: z.int().check(z.gte(0), z.lte(10_000)),
      armyPpmPerSymbiosomeLevel: z.int().check(z.gte(0), z.lte(10_000)),
      maxApexPercent: z.int().check(z.gte(0), z.lte(99)),
      roles: z
        .strictObject({
          attack: SplitSchema,
          defense: SplitSchema,
          mixed: SplitSchema,
          movement: SplitSchema,
        } satisfies Record<HeroRole, unknown>)
        .check(z.refine(sameTotal, { message: "tous les rôles ont le même total" })),
    }),
    /**
     * Les organismes simulés sortis des eaux jouent tant que le monde a moins de `belowHumans`
     * joueurs humains (décision du propriétaire, ADR 0111, décision 9). Leur armée : des cellules
     * d'une seule sorte, sans branche, autant que leur garde au dernier jour le permet
     * (`armyPercent` de la garde) ; leur unité APEX : `unitPercent` de leur attaque et de leur garde.
     */
    simulated: z.strictObject({
      belowHumans: z.int().check(z.gte(1), z.lte(500)),
      troop: z.enum(TROOP_IDS),
      armyPercent: z.int().check(z.gte(1), z.lte(1000)),
      unitPercent: z.int().check(z.gte(0), z.lte(1000)),
    }),
  })
  .check(
    z.refine((tournament) => sameValue(tournament.lineages, tournament.defenseWeightPercent), {
      message: "toutes les lignées ont la même valeur",
      path: ["lineages"],
    }),
  );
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
    armyPpmPerPowerTenth: 100,
    armyPpmPerSymbiosomeLevel: 3500,
    maxApexPercent: 50,
    roles: {
      attack: { attackPercent: 60, defensePercent: 40 },
      defense: { attackPercent: 40, defensePercent: 60 },
      mixed: { attackPercent: 50, defensePercent: 50 },
      movement: { attackPercent: 50, defensePercent: 50 },
    },
  },
  simulated: { belowHumans: 50, troop: "eurypterid", armyPercent: 400, unitPercent: 25 },
});
