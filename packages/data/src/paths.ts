/**
 * Les 27 chemins (spécification `docs/specs/2026-12-06-les-27-chemins-design.md`, ADR 0069) : leur
 * schéma et leurs chiffres, à part de `schema.ts` et de `balance.ts`, qui les reprennent sous
 * `paths`. Tout changement de chiffre se note dans docs/equilibrage/journal.md.
 *
 * Une fourche est un contenu de la mécanique « choisir sa branche » : son palier ne s'ouvre
 * jamais avant celui de l'ordre `choosePath` dans la table de déblocage (règle B-23). Tant que
 * cet ordre n'est dans aucun palier (`UNOPENED_ORDERS`, ADR 0077), aucune fourche ne s'ouvre.
 */
import { z } from "zod/mini";
import { PATH_FORKS, PATH_IDS, STAT_IDS, TROOP_IDS } from "./ids";
import type { PathFork, PathId } from "./ids";

const positiveInt = z.int().check(z.positive());
const percent = z.int().check(z.gte(-100), z.lte(100));

/**
 * Ce qu'une branche ajoute à une statistique, en pourcentage : `percent`, plus `perZonePercent`
 * par zone de l'océan au-dessus des abysses (zone 0).
 */
const EffectSchema = z.strictObject({ stat: z.enum(STAT_IDS), percent, perZonePercent: percent });

/** Une branche : sa fourche, sa troupe, et ce qu'elle change pour toute la saison. */
const BranchSchema = z
  .strictObject({
    fork: z.enum(PATH_FORKS),
    /** La cellule fille que la branche ouvre ; elle ne demande aucun gène. */
    troop: z.enum(TROOP_IDS),
    /** Ses bonus de statistiques, un par statistique. */
    effects: z.array(EffectSchema).check(z.minLength(1)),
    /** Ne perd rien sans air : ni la baisse d'une zone anoxique, ni la crise anoxique. */
    anoxiaProof: z.boolean(),
    /** Des niveaux de Récepteurs en plus pour espionner, et autant pour déjouer les espions. */
    spyLevels: z.int().check(z.gte(0), z.lte(10)),
    /** Le préavis d'une attaque qui approche, en minutes ; `null` : celui de tous. */
    warningMinutes: z.nullable(positiveInt),
    /**
     * Le butin d'une attaque gagnée (pillage d'un organisme simulé, jamais un duel, ADR 0129),
     * plus grand de ce pourcentage. Jamais en défense, en récolte ni en chasse ; jamais un malus
     * (ADR 0069).
     */
    wonLootPercent: z.int().check(z.gte(0), z.lte(100)),
  })
  .check(
    z.refine(
      (branch) =>
        new Set(branch.effects.map((effect) => effect.stat)).size === branch.effects.length,
      {
        message: "un seul bonus par statistique",
      },
    ),
  );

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
      strongPercent: z.int().check(z.gte(101)),
      weakPercent: z.int().check(z.gte(1), z.lte(99)),
    }),
    forks: z.strictObject({
      breath: ForkSchema,
      sense: ForkSchema,
      body: ForkSchema,
    } satisfies Record<PathFork, unknown>),
    branches: z.strictObject({
      photosynthesis: BranchSchema,
      chemosynthesis: BranchSchema,
      fermentation: BranchSchema,
      magnetosomes: BranchSchema,
      ocellus: BranchSchema,
      pseudopods: BranchSchema,
      shell: BranchSchema,
      colony: BranchSchema,
      greatPredator: BranchSchema,
    } satisfies Record<PathId, unknown>),
  })
  .check(
    z.superRefine((paths, context) => {
      const troops = PATH_IDS.map((id) => paths.branches[id].troop);
      if (new Set(troops).size !== troops.length) {
        context.addIssue({ code: "custom", message: "une troupe pour une seule branche" });
      }
      for (const fork of PATH_FORKS) {
        const mine = PATH_IDS.filter((id) => paths.branches[id].fork === fork);
        const cycle = [...paths.forks[fork].cycle].sort();
        if (cycle.join() !== [...mine].sort().join()) {
          context.addIssue({
            code: "custom",
            message: `le cercle de ${fork} : ses trois branches`,
          });
        }
      }
      // Les fourches se suivent : chacune s'ouvre à un palier plus haut que la précédente.
      const tiers = PATH_FORKS.map((fork) => paths.forks[fork].tier);
      if (tiers.some((tier, index) => index > 0 && tier <= (tiers[index - 1] ?? 0))) {
        context.addIssue({
          code: "custom",
          message: "les fourches se suivent, palier après palier",
        });
      }
    }),
  );
export type Paths = z.infer<typeof PathsSchema>;

/**
 * Ce qu'une branche n'a pas : ni espion de plus, ni préavis à elle, ni défense contre l'anoxie,
 * ni butin de plus aux attaques gagnées.
 */
const PLAIN = {
  anoxiaProof: false,
  spyLevels: 0,
  warningMinutes: null,
  wonLootPercent: 0,
} as const;

export const PATHS = {
  counter: { strongPercent: 200, weakPercent: 50 },
  forks: {
    // Jour 4 : le palier 7 (spécification, partie 3). Photosynthèse bat Fermentation, qui bat
    // Chimiosynthèse, qui bat Photosynthèse.
    breath: { tier: 7, cycle: ["photosynthesis", "fermentation", "chemosynthesis"] },
    // Jour 9 : le palier 9. L'Ocelle bat les Magnétosomes, qui battent les Pseudopodes, qui
    // battent l'Ocelle.
    sense: { tier: 9, cycle: ["ocellus", "magnetosomes", "pseudopods"] },
    // Jour 17 : le palier 11. La Coque arrête le Grand prédateur, qui dévore la Colonie, qui
    // submerge la Coque.
    body: { tier: 11, cycle: ["shell", "greatPredator", "colony"] },
  },
  branches: {
    photosynthesis: {
      ...PLAIN,
      fork: "breath",
      troop: "diatom",
      effects: [{ stat: "sugarProduction", percent: 3, perZonePercent: 4 }],
    },
    chemosynthesis: {
      ...PLAIN,
      fork: "breath",
      troop: "beggiatoa",
      effects: [{ stat: "sugarProduction", percent: 18, perZonePercent: -5 }],
    },
    fermentation: {
      ...PLAIN,
      fork: "breath",
      troop: "metopus",
      effects: [{ stat: "sugarProduction", percent: 8, perZonePercent: 0 }],
      anoxiaProof: true,
    },
    // Trajets 20 % plus courts : attaques, chasses, renforts, récoltes.
    magnetosomes: {
      ...PLAIN,
      fork: "sense",
      troop: "nauplius",
      effects: [{ stat: "travelTime", percent: -20, perZonePercent: 0 }],
    },
    // Deux niveaux d'espion de plus (et autant pour déjouer), un préavis de 30 minutes au lieu
    // de celui de tous, et la défense.
    ocellus: {
      ...PLAIN,
      fork: "sense",
      troop: "erythropsidinium",
      effects: [{ stat: "defense", percent: 15, perZonePercent: 0 }],
      spyLevels: 2,
      warningMinutes: 30,
    },
    // Le butin porté, et les protéines des chasses.
    pseudopods: {
      ...PLAIN,
      fork: "sense",
      troop: "foraminifer",
      effects: [
        { stat: "carry", percent: 25, perZonePercent: 0 },
        { stat: "huntProteins", percent: 15, perZonePercent: 0 },
      ],
    },
    // La défense.
    shell: {
      ...PLAIN,
      fork: "body",
      troop: "coccolithophore",
      effects: [{ stat: "defense", percent: 15, perZonePercent: 0 }],
    },
    // L'entretien de toutes les cellules filles. Les réductions d'entretien se multiplient
    // (ADR 0093) : ces deux points se retirent de l'entretien déjà réduit par les autres, et
    // l'allègent de 2 % à tout moment, quelle que soit la pile. Quand elles s'additionnaient,
    // les 10 points d'avant valaient de 22 à 26 % d'entretien réel (RJ-09, ADR 0079), et ces
    // deux points rien du tout une fois la pile au plancher de −75 % (journal, 10/12/2026).
    colony: {
      ...PLAIN,
      fork: "body",
      troop: "volvox",
      effects: [{ stat: "upkeep", percent: -2, perZonePercent: 0 }],
    },
    // L'attaque, et le butin des attaques gagnées : il rapporte plus à qui attaque bien (ADR
    // 0079, décision 3). +25 % est une estimation, à régler par la mesure (journal, RJ-09).
    greatPredator: {
      ...PLAIN,
      fork: "body",
      troop: "ctenophore",
      effects: [{ stat: "attack", percent: 15, perZonePercent: 0 }],
      wonLootPercent: 25,
    },
  },
} satisfies z.input<typeof PathsSchema>;
