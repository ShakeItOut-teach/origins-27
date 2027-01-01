/**
 * Les schémas des bâtiments de la cellule (sortis de schema.ts, au-dessus du plafond de lignes) :
 * ce que fait un niveau de chacun, et ce qu'il coûte.
 */
import { z } from "zod/mini";
import type { ORGANELLE_IDS } from "./ids";
import { RESOURCE_IDS, STAT_IDS } from "./ids";
import { CostSchema } from "./troops";

const positiveInt = z.int().check(z.positive());
const nonNegativeInt = z.int().check(z.nonnegative());

/** Ce que fait chaque niveau d'un bâtiment. */
export const OrganelleEffectSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("production"),
    resource: z.enum(RESOURCE_IDS),
    /** Millièmes d'unité produits par seconde, par niveau (500 = 0,5 par seconde). */
    milliPerSecondPerLevel: positiveInt,
  }),
  z.strictObject({ kind: z.literal("storage"), addPerLevel: positiveInt }),
  z.strictObject({ kind: z.literal("tapYield"), addPercentPerLevel: positiveInt }),
  /**
   * Fait naître les cellules filles, sans limite de nombre. Chaque niveau au-delà du premier
   * accélère les naissances de ce pourcentage.
   */
  z.strictObject({ kind: z.literal("trainingSpeed"), percentPerLevel: positiveInt }),
  z.strictObject({ kind: z.literal("transformSpeed"), percentPerLevel: positiveInt }),
  /** Points de défense ajoutés par niveau, contre les attaques des rivaux. */
  z.strictObject({ kind: z.literal("defense"), perLevel: positiveInt }),
  /** Un pourcentage ajouté à une statistique, par niveau (récolte, chasse…). */
  z.strictObject({
    kind: z.literal("bonus"),
    stat: z.enum(STAT_IDS),
    percentPerLevel: z.int(),
  }),
  /** Le laboratoire : chaque niveau au-delà du premier accélère les recherches qui durent. */
  z.strictObject({ kind: z.literal("research"), percentPerLevel: positiveInt }),
  /** Le Noyau : il commande les autres bâtiments, sans statistique à lui (ADR 0104). */
  z.strictObject({ kind: z.literal("command") }),
  /**
   * Exprime les évolutions et vend les mutations ; chaque niveau au-delà du premier change le
   * prix d’une mutation de ce pourcentage (négatif : moins cher).
   */
  z.strictObject({
    kind: z.literal("genome"),
    mutationCostPercentPerLevel: z.int().check(z.gte(-20), z.lte(-1)),
  }),
  z.strictObject({ kind: z.literal("heroHouse"), attackPercentPerLevel: positiveInt }),
  z.strictObject({ kind: z.literal("none") }),
  /** Loge et forme les sondes d'espionnage ; son niveau fixe ce qu'un espionnage révèle. */
  z.strictObject({ kind: z.literal("spy"), spiesPerLevel: positiveInt }),
]);

export const OrganelleSchema = z.strictObject({
  /** Palier à partir duquel l'organite peut être construit. */
  tier: nonNegativeInt,
  troopRank: z.optional(z.int().check(z.gte(2))),
  buildCost: CostSchema,
  buildSeconds: positiveInt,
  firstBuild: z.optional(z.strictObject({ cost: CostSchema, seconds: positiveInt })),
  /** Briques demandées pour passer au niveau 2 ; grandit ensuite comme le reste. */
  upgradeBricks: nonNegativeInt,
  maxLevel: positiveInt,
  effect: OrganelleEffectSchema,
});

export const OrganellesSchema = z.strictObject({
  mitochondrion: OrganelleSchema,
  vacuole: OrganelleSchema,
  cilia: OrganelleSchema,
  ribosome: OrganelleSchema,
  nursery: OrganelleSchema,
  wall: OrganelleSchema,
  golgi: OrganelleSchema,
  nucleus: OrganelleSchema,
  lysosome: OrganelleSchema,
  receptor: OrganelleSchema,
  plasmid: OrganelleSchema,
  reticulum: OrganelleSchema,
  symbiosome: OrganelleSchema,
  junctions: OrganelleSchema,
  spliceosome: OrganelleSchema,
} satisfies Record<(typeof ORGANELLE_IDS)[number], unknown>);
