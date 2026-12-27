/**
 * La grille des gènes (ADR 0112) : trois lignes de quatre gènes, une colonne par famille. Le
 * schéma de ses réglages, et la règle qui la tient pleine : à chaque ligne, un gène par famille.
 */
import { z } from "zod/mini";
import { GENE_FAMILIES, RESOURCE_IDS } from "./ids";
import type { GeneFamily } from "./ids";

/** Le nombre de lignes de la grille. */
export const GENE_ROWS = 3;

export const GeneRowSchema = z.int().check(z.gte(1), z.lte(GENE_ROWS));

export const GeneGridSchema = z.strictObject({
  /** Le palier où s'ouvre chaque ligne, de la première à la dernière, en montant. */
  rowTiers: z.array(z.int().check(z.positive())).check(
    z.length(GENE_ROWS),
    z.refine((tiers) =>
      tiers.every((tier, index) => index === 0 || tier > (tiers[index - 1] ?? 0)),
    ),
  ),
  /** Les gènes que l'on prend dans une ligne ; les autres sont écartés. */
  perRow: z.number().check(z.int(), z.gte(1), z.lte(GENE_FAMILIES.length - 1)),
  /**
   * Le prix d'une ligne, pour tous ses gènes : `base` à la première, puis le carré du prix de la
   * ligne d'avant (« Le carré du prix d'avant »).
   */
  price: z.strictObject({ resource: z.enum(RESOURCE_IDS), base: z.int().check(z.gte(2)) }),
});

interface GridGene {
  readonly family: GeneFamily;
  readonly row: number;
}

/** Chaque ligne de la grille a exactement un gène de chaque famille. */
export function gridIsFull(genes: Readonly<Record<string, GridGene>>): boolean {
  for (let row = 1; row <= GENE_ROWS; row += 1) {
    const families = Object.values(genes)
      .filter((gene) => gene.row === row)
      .map((gene) => gene.family);
    if (families.length !== GENE_FAMILIES.length) return false;
    if (new Set(families).size !== GENE_FAMILIES.length) return false;
  }
  return true;
}
