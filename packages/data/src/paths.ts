/**
 * Les 27 chemins (spécification `docs/specs/2026-12-06-les-27-chemins-design.md`, ADR 0069) : leur
 * schéma et leurs chiffres, à part de `schema.ts` et de `balance.ts`, qui les reprennent sous
 * `paths`. Tout changement de chiffre se note dans docs/equilibrage/journal.md.
 *
 * Une fourche est un contenu de la mécanique « choisir sa branche » : son palier ne s'ouvre
 * jamais avant celui de l'ordre `choosePath` dans la table de déblocage (règle B-23). Tant que
 * cet ordre n'est dans aucun palier (`UNOPENED_ORDERS`, ADR 0077), aucune fourche ne s'ouvre.
 */
import { z } from "zod";
import { PATH_FORKS, PATH_IDS, STAT_IDS, TROOP_IDS } from "./ids";
import type { PathFork, PathId } from "./ids";

const positiveInt = z.number().int().positive();
const percent = z.number().int().min(-100).max(100);

/** Une branche : sa fourche, sa troupe, et ce qu'elle change pour toute la saison. */
const BranchSchema = z.strictObject({
  fork: z.enum(PATH_FORKS),
  /** La cellule fille que la branche ouvre ; elle ne demande aucun gène. */
  troop: z.enum(TROOP_IDS),
  /**
   * Ce que la branche ajoute à une statistique, en pourcentage : `percent`, plus
   * `perZonePercent` par zone de l'océan au-dessus des abysses (zone 0).
   */
  effect: z.strictObject({ stat: z.enum(STAT_IDS), percent, perZonePercent: percent }),
  /** Ne perd rien sans air : ni la baisse d'une zone anoxique, ni la crise anoxique. */
  anoxiaProof: z.boolean(),
});

/** Une fourche : son palier, et le cercle de ses branches (chacune bat la suivante). */
const ForkSchema = z.strictObject({
  tier: positiveInt,
  cycle: z.tuple([z.enum(PATH_IDS), z.enum(PATH_IDS), z.enum(PATH_IDS)]),
});

export const PathsSchema = z
  .strictObject({
    /**
     * Le contre entre branches d'une même fourche, sur les seules troupes de branche : en
     * pourcentage de leur attaque (ou défense) contre la branche qu'elles battent, et contre
     * celle qui les bat. Aucun tirage (règle B-25).
     */
    counter: z.strictObject({
      strongPercent: z.number().int().min(101),
      weakPercent: z.number().int().min(1).max(99),
    }),
    forks: z.strictObject({ breath: ForkSchema } satisfies Record<PathFork, unknown>),
    branches: z.strictObject({
      photosynthesis: BranchSchema,
      chemosynthesis: BranchSchema,
      fermentation: BranchSchema,
    } satisfies Record<PathId, unknown>),
  })
  .superRefine((paths, context) => {
    const troops = PATH_IDS.map((id) => paths.branches[id].troop);
    if (new Set(troops).size !== troops.length) {
      context.addIssue({ code: "custom", message: "une troupe pour une seule branche" });
    }
    for (const fork of PATH_FORKS) {
      const mine = PATH_IDS.filter((id) => {
        // En texte : tant qu'une seule fourche existe, le type ne voit pas d'autre cas.
        const home: string = paths.branches[id].fork;
        return home === fork;
      });
      const cycle = [...paths.forks[fork].cycle].sort();
      if (cycle.join() !== [...mine].sort().join()) {
        context.addIssue({ code: "custom", message: `le cercle de ${fork} : ses trois branches` });
      }
    }
  });
export type Paths = z.infer<typeof PathsSchema>;

export const PATHS = {
  counter: { strongPercent: 200, weakPercent: 50 },
  forks: {
    // Jour 4 : le palier 7 (spécification, partie 3). Photosynthèse bat Fermentation, qui bat
    // Chimiosynthèse, qui bat Photosynthèse.
    breath: { tier: 7, cycle: ["photosynthesis", "fermentation", "chemosynthesis"] },
  },
  branches: {
    photosynthesis: {
      fork: "breath",
      troop: "diatom",
      effect: { stat: "sugarProduction", percent: 3, perZonePercent: 4 },
      anoxiaProof: false,
    },
    chemosynthesis: {
      fork: "breath",
      troop: "beggiatoa",
      effect: { stat: "sugarProduction", percent: 18, perZonePercent: -5 },
      anoxiaProof: false,
    },
    fermentation: {
      fork: "breath",
      troop: "metopus",
      effect: { stat: "sugarProduction", percent: 8, perZonePercent: 0 },
      anoxiaProof: true,
    },
  },
} satisfies z.input<typeof PathsSchema>;
