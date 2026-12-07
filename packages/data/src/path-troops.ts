/**
 * Les cellules filles des 27 chemins : leurs chiffres, que `troops.ts` reprend avec les autres
 * sous `TROOPS` (et y vérifie par son schéma). Tout changement de chiffre se note dans
 * docs/equilibrage/journal.md.
 */
export const PATH_TROOP_STATS = {
  // La fourche du souffle (les 27 chemins) : des troupes de rang 2, ouvertes par une branche et
  // non par des gènes. Elles n'existent que pour qui a pris leur branche (`data/paths.ts`).
  diatom: {
    tier: 7,
    family: null,
    genes: 0,
    cost: { sugar: 60, bricks: 50 },
    proteins: 2,
    seconds: 60,
    power: 1,
    defense: 4,
    carry: 3,
    upkeep: 2,
  },
  beggiatoa: {
    tier: 7,
    family: null,
    genes: 0,
    cost: { sugar: 90, bricks: 30 },
    proteins: 4,
    seconds: 60,
    power: 4,
    defense: 2,
    carry: 1,
    upkeep: 2,
  },
  metopus: {
    tier: 7,
    family: null,
    genes: 0,
    cost: { sugar: 70, bricks: 40 },
    proteins: 3,
    seconds: 50,
    power: 3,
    defense: 3,
    carry: 2,
    upkeep: 2,
  },
  // La fourche de la perception (RJ-07) : des troupes de rang 3, au palier de la fourche (9,
  // jour 9), quatre jours avant les troupes de rang 3 à gènes (palier 10).
  nauplius: {
    tier: 9,
    family: null,
    genes: 0,
    cost: { sugar: 200, bricks: 90 },
    proteins: 12,
    seconds: 110,
    power: 8,
    defense: 2,
    carry: 5,
    upkeep: 3,
  },
  erythropsidinium: {
    tier: 9,
    family: null,
    genes: 0,
    cost: { sugar: 160, bricks: 160 },
    proteins: 12,
    seconds: 150,
    power: 4,
    defense: 11,
    carry: 3,
    upkeep: 3,
  },
  foraminifer: {
    tier: 9,
    family: null,
    genes: 0,
    cost: { sugar: 190, bricks: 120 },
    proteins: 10,
    seconds: 150,
    power: 6,
    defense: 4,
    carry: 9,
    upkeep: 3,
  },
};
