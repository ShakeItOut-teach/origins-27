/**
 * Les 27 chemins (spécification du 2026-12-06, ADR 0069) : à chaque fourche, le joueur prend une
 * branche pour toute la saison. La première fourche est celle du souffle (respirer), la deuxième
 * celle de la perception (percevoir), au jour 9. `ids.ts` les reprend avec les autres listes.
 */
export const PATH_FORKS = ["breath", "sense"] as const;
export type PathFork = (typeof PATH_FORKS)[number];
export const PATH_IDS = [
  "photosynthesis",
  "chemosynthesis",
  "fermentation",
  "magnetosomes",
  "ocellus",
  "pseudopods",
] as const;
export type PathId = (typeof PATH_IDS)[number];
