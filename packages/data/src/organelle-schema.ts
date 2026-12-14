/**
 * Les schémas des bâtiments de la cellule (sortis de schema.ts, au-dessus du plafond de lignes) :
 * ce que fait un niveau de chacun, et ce qu'il coûte.
 */
import { z } from "zod";
import type { ORGANELLE_IDS } from "./ids";
import { RESOURCE_IDS, STAT_IDS } from "./ids";
import { CostSchema } from "./troops";

const positiveInt = z.number().int().positive();
const nonNegativeInt = z.number().int().nonnegative();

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
  /** Points de défense ajoutés par niveau, contre les attaques des rivaux. */
  z.strictObject({ kind: z.literal("defense"), perLevel: positiveInt }),
  /** Un pourcentage ajouté à une statistique, par niveau (récolte, chasse…). */
  z.strictObject({
    kind: z.literal("bonus"),
    stat: z.enum(STAT_IDS),
    percentPerLevel: z.number().int(),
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
    mutationCostPercentPerLevel: z.number().int().min(-20).max(-1),
  }),
  /** Loge le compagnon ; chaque niveau au-delà du premier ajoute ce pourcentage d’attaque. */
  z.strictObject({ kind: z.literal("companion"), attackPercentPerLevel: positiveInt }),
  /**
   * Ouvre l’alliance ; chaque niveau au-delà du premier ajoute des dons par jour, et ce
   * pourcentage à l’aide reçue sur un chantier.
   */
  z.strictObject({
    kind: z.literal("embassy"),
    donationsPerLevel: positiveInt,
    helpPercentPerLevel: positiveInt,
  }),
  /** Loge et forme les sondes d'espionnage ; son niveau fixe ce qu'un espionnage révèle. */
  z.strictObject({ kind: z.literal("spy"), spiesPerLevel: positiveInt }),
]);

export const OrganelleSchema = z.strictObject({
  /** Palier à partir duquel l'organite peut être construit. */
  tier: nonNegativeInt,
  buildCost: CostSchema,
  buildSeconds: positiveInt,
  /** Briques demandées pour passer au niveau 2 ; grandit ensuite comme le reste. */
  upgradeBricks: nonNegativeInt,
  maxLevel: positiveInt,
  effect: OrganelleEffectSchema,
});

/** Les quatorze bâtiments, chacun décrit une fois. */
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
} satisfies Record<(typeof ORGANELLE_IDS)[number], unknown>);
