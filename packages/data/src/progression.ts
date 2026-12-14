/**
 * La progression du lot 3 (ADR 0104, décisions 1A et 6B ; ADR 0106) : ce que le Noyau demande pour
 * monter d'un rang, par rotation. Validée avec tout l'équilibrage par `BalanceSchema`.
 * Tout changement se note dans docs/equilibrage/journal.md, avec la mesure avant et après.
 */
import { z } from "zod";
import { ORGANELLE_IDS } from "./ids";
import type { OrganelleId } from "./ids";

/** Les organites qu'un rang demande : jamais le Noyau, chacun une fois. */
const Demanded = z
  .array(z.enum(ORGANELLE_IDS).exclude(["nucleus"]))
  .min(1)
  .refine((ids) => new Set(ids).size === ids.length);

/**
 * Pour monter le Noyau au rang r, les organites de la ligne r doivent être bâtis au rang r − 1
 * (le plus haut que le Noyau leur permet). `ranks` : une ligne par rang, à partir du rang 2 ;
 * au-delà, les lignes de `cycle` tournent, la première au rang qui suit la dernière de `ranks`.
 */
export const NucleusRotationSchema = z.strictObject({
  ranks: z.array(Demanded).min(1),
  cycle: z.array(Demanded).min(1),
});
export type NucleusRotation = z.infer<typeof NucleusRotationSchema>;

/** Un organite qu’un rang peut demander. */
type Demand = Exclude<OrganelleId, "nucleus">;

/** Rangs pairs à partir du 14 : produire, voyager, défendre, chasser, le compagnon, récolter. */
const EVEN: Demand[] = ["mitochondrion", "cilia", "wall", "lysosome", "symbiosome", "golgi"];
/** Rangs impairs à partir du 15 : garder, bâtir, l'armée, espionner, les gènes, la recherche, l'alliance. */
const ODD: Demand[] = [
  "vacuole",
  "ribosome",
  "nursery",
  "receptor",
  "plasmid",
  "reticulum",
  "junctions",
];

/**
 * La rotation mesurée (lot 3, § 1.4) : les rangs 2 à 6 ne demandent que les quatre organites du
 * tout début ; 5 à 7 organites dès le rang 9 ; l'ensemble change à chaque rang.
 */
export const NUCLEUS_ROTATION = {
  ranks: [
    ["mitochondrion", "vacuole", "cilia"],
    ["mitochondrion", "vacuole", "ribosome"],
    ["mitochondrion", "cilia", "ribosome"],
    ["vacuole", "cilia", "ribosome"],
    ["mitochondrion", "vacuole", "cilia", "ribosome"],
    ["mitochondrion", "ribosome", "nursery", "plasmid"],
    ["vacuole", "cilia", "ribosome", "nursery", "plasmid"],
    ["mitochondrion", "ribosome", "nursery", "wall", "receptor", "plasmid"],
    ["mitochondrion", "vacuole", "cilia", "wall", "golgi", "plasmid"],
    ["vacuole", "ribosome", "nursery", "receptor", "golgi", "lysosome"],
    ["mitochondrion", "cilia", "wall", "lysosome", "reticulum", "symbiosome", "plasmid"],
    ["vacuole", "ribosome", "nursery", "receptor", "golgi", "plasmid", "reticulum"],
  ],
  cycle: [EVEN, ODD],
} satisfies z.input<typeof NucleusRotationSchema>;
