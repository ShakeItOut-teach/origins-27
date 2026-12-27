/**
 * Les schémas des recherches et des évolutions que le Plasmide exprime (ADR 0104, sortis de
 * schema.ts, au-dessus du plafond de lignes) : le prix et la durée de chaque niveau, et la courbe
 * de ce qu'il rapporte (ADR 0145).
 */
import { z } from "zod/mini";
import { EVOLUTION_BRANCHES, EVOLUTION_IDS, STAT_IDS } from "./ids";

const positiveInt = z.int().check(z.positive());

/** Les règles communes à toutes les évolutions. */
export const ResearchSchema = z
  .strictObject({
    tier: positiveInt,
    maxLevel: positiveInt,
    openLevel: positiveInt,
    /** Le coût et la durée sont multipliés par ces pourcentages à chaque niveau. */
    costGrowthPercent: z.int().check(z.gte(100)),
    timeGrowthPercent: z.int().check(z.gte(100)),
    /** Le plus qu’un niveau coûte, pour chaque ressource, en unités : la croissance s’y arrête. */
    maxPrice: positiveInt,
    /**
     * Ce que rapporte chaque niveau d’une évolution, en pourcentage de ce que rapportait le
     * précédent (100 : tous les niveaux rapportent autant).
     */
    bonusGrowthPercent: z.int().check(z.gte(100)),
    /**
     * Le niveau où une évolution donne exactement `bonusAnchorLevel × percentPerLevel` : un niveau
     * que les évolutions atteignent.
     */
    bonusAnchorLevel: positiveInt,
    /** Une réduction ne descend jamais plus bas, quel que soit son niveau. */
    reductionFloorPercent: z.int().check(z.lte(0)),
  })
  .check(z.refine((research) => research.bonusAnchorLevel <= research.maxLevel))
  .check(z.refine((research) => research.openLevel <= research.maxLevel));

/** Chaque évolution : sa branche, sa statistique, ce qu'elle rapporte et ce qu'elle coûte. */
export const EvolutionsSchema = z.record(
  z.enum(EVOLUTION_IDS),
  z.strictObject({
    branch: z.enum(EVOLUTION_BRANCHES),
    stat: z.enum(STAT_IDS),
    /**
     * Pourcentage moyen par niveau jusqu’au niveau d’ancrage (négatif pour une réduction) : au
     * niveau `research.bonusAnchorLevel`, l’évolution donne exactement ce pourcentage fois ce
     * niveau. Les niveaux suivent la courbe de `research.bonusGrowthPercent` (ADR 0145).
     */
    percentPerLevel: z.int(),
    cost: z.strictObject({ sugar: positiveInt, bricks: positiveInt, proteins: positiveInt }),
    seconds: positiveInt,
  }),
);
