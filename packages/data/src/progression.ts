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

/**
 * Rangs pairs à partir du 14 : produire, voyager, défendre, la maison des héros. L'Emballeur et
 * l'Estomac, retirés, n'y sont plus (ADR 0135).
 */
const EVEN: Demand[] = ["mitochondrion", "cilia", "wall", "symbiosome"];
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
 * tout début ; 4 à 6 organites dès le rang 9 (deux de moins depuis le retrait de l’Emballeur et
 * de l’Estomac, ADR 0135) ; l’ensemble change à chaque rang.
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
    ["mitochondrion", "vacuole", "cilia", "wall", "plasmid"],
    ["vacuole", "ribosome", "nursery", "receptor"],
    ["mitochondrion", "cilia", "wall", "reticulum", "symbiosome", "plasmid"],
    ["vacuole", "ribosome", "nursery", "receptor", "plasmid", "reticulum"],
  ],
  cycle: [EVEN, ODD],
} satisfies z.input<typeof NucleusRotationSchema>;

/**
 * Un rang de cellules filles (décision 6B : plus de date pour les rangs 3, 4 et 5) : les organites
 * qu'il demande au même niveau — toujours l'armée (Centrosome, Réticulum), plus deux qui changent
 * d'un rang à l'autre —, puis une recherche au Réticulum, que son effet `research` accélère.
 */
export const TroopRankSchema = z.strictObject({
  rank: z.number().int().min(2),
  level: z.number().int().positive(),
  organelles: Demanded,
  cost: z.strictObject({
    sugar: z.number().int().nonnegative(),
    bricks: z.number().int().nonnegative(),
    proteins: z.number().int().nonnegative(),
  }),
  /** La durée de la recherche, avant l'accélération du Réticulum. */
  hours: z.number().int().positive(),
  /**
   * Le palier qui ouvrait ce rang avant la recherche : une partie d'avant qui l'avait atteint
   * garde le rang (règle « ne jamais retirer », B-20).
   */
  formerTier: z.number().int().positive(),
});
export const TroopRanksSchema = z.array(TroopRankSchema).min(1);
export type TroopRank = z.infer<typeof TroopRankSchema>;

/** La table mesurée (lot 3, § 1.5) : niveaux 4, 8, 12, 16 ; 1 h, puis 24, 36 et 48 h de base. */
export const TROOP_RANKS = [
  {
    rank: 2,
    level: 4,
    organelles: ["nursery", "reticulum", "symbiosome", "ribosome"],
    cost: { sugar: 200, bricks: 200, proteins: 50 },
    hours: 1,
    formerTier: 8,
  },
  {
    rank: 3,
    level: 8,
    organelles: ["nursery", "reticulum", "wall", "vacuole"],
    cost: { sugar: 2000, bricks: 2000, proteins: 500 },
    hours: 24,
    formerTier: 10,
  },
  {
    rank: 4,
    level: 12,
    organelles: ["nursery", "reticulum", "receptor", "junctions"],
    cost: { sugar: 20000, bricks: 20000, proteins: 2000 },
    hours: 36,
    formerTier: 11,
  },
  {
    rank: 5,
    level: 16,
    organelles: ["nursery", "reticulum", "symbiosome", "mitochondrion"],
    cost: { sugar: 100000, bricks: 100000, proteins: 4000 },
    hours: 48,
    formerTier: 12,
  },
] satisfies z.input<typeof TroopRanksSchema>;

/** Ce que la cohérence des rangs regarde dans l'équilibrage. */
interface RankedBalance {
  readonly troopRanks: readonly TroopRank[];
  readonly troops: Readonly<Record<string, { readonly rank: number }>>;
}

/**
 * Les rangs se suivent à partir de 2, de plus en plus haut (niveau, palier d'avant) ; aucune
 * cellule fille ne demande un rang que la table n'ouvre pas.
 */
export function troopRanksHold(balance: RankedBalance): boolean {
  const ranks = balance.troopRanks;
  const ordered = ranks.every((entry, index) => {
    const previous = ranks[index - 1];
    return (
      entry.rank === index + 2 &&
      (previous === undefined ||
        (entry.level > previous.level && entry.formerTier >= previous.formerTier))
    );
  });
  const top = ranks.length + 1;
  return ordered && Object.values(balance.troops).every((troop) => troop.rank <= top);
}
