/**
 * Les évolutions : des caractères que le Noyau exprime, niveau après niveau. Trois branches. Les
 * quinze s'expriment dans toutes les saisons (le tirage « dormante / favorisée » est retiré, RJ-03).
 * `ids.ts` les reprend avec les autres listes.
 */
export const EVOLUTION_BRANCHES = ["combat", "defense", "harvest"] as const;
export type EvolutionBranch = (typeof EVOLUTION_BRANCHES)[number];
export const EVOLUTION_IDS = [
  "venom",
  "frenzy",
  "plunder",
  "pursuit",
  "shell",
  "frugal",
  "reserve",
  "repair",
  "enzymes",
  "synthesis",
  "foraging",
  "digestion",
  // Les trois recherches qui renforcent les héros (propriétaire, 19/12/2026).
  "ferocity",
  "rampart",
  "current",
] as const;
export type EvolutionId = (typeof EVOLUTION_IDS)[number];
