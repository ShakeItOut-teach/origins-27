/**
 * Les bâtiments de la cellule (sortis de balance.ts, au-dessus du plafond de lignes). Validés
 * avec tout l’équilibrage par `BalanceSchema`.
 * Tout changement se note dans docs/equilibrage/journal.md, avec la mesure avant et après.
 */
export const ORGANELLES = {
  mitochondrion: {
    tier: 1,
    buildCost: { sugar: 1, bricks: 0 },
    // Le début est rapide : les trois premiers organites mènent à la goutte (palier 3).
    buildSeconds: 3,
    upgradeBricks: 20,
    maxLevel: 5,
    effect: { kind: "production", resource: "sugar", milliPerSecondPerLevel: 500 },
  },
  vacuole: {
    tier: 1,
    buildCost: { sugar: 30, bricks: 0 },
    buildSeconds: 23,
    upgradeBricks: 30,
    maxLevel: 5,
    // Au niveau 5, la réserve doit contenir le prix du plus cher des organites (Noyau 5 :
    // 2 457 briques). Elle est grande pour qu'un joueur peu présent garde de quoi bâtir.
    effect: { kind: "storage", addPerLevel: 520 },
  },
  cilia: {
    tier: 1,
    buildCost: { sugar: 35, bricks: 0 },
    buildSeconds: 30,
    upgradeBricks: 40,
    maxLevel: 5,
    effect: { kind: "bonus", stat: "travelTime", percentPerLevel: -4 },
  },
  ribosome: {
    tier: 2,
    buildCost: { sugar: 120, bricks: 0 },
    buildSeconds: 60,
    upgradeBricks: 40,
    maxLevel: 5,
    effect: { kind: "production", resource: "bricks", milliPerSecondPerLevel: 200 },
  },
  nursery: {
    tier: 4,
    buildCost: { sugar: 150, bricks: 40 },
    buildSeconds: 90,
    upgradeBricks: 320,
    maxLevel: 5,
    effect: { kind: "trainingSpeed", percentPerLevel: 25 },
  },
  wall: {
    tier: 5,
    buildCost: { sugar: 180, bricks: 320 },
    buildSeconds: 120,
    upgradeBricks: 400,
    maxLevel: 5,
    effect: { kind: "defense", perLevel: 4 },
  },
  golgi: {
    tier: 6,
    buildCost: { sugar: 180, bricks: 400 },
    buildSeconds: 150,
    upgradeBricks: 480,
    maxLevel: 5,
    effect: { kind: "bonus", stat: "gather", percentPerLevel: 10 },
  },
  nucleus: {
    tier: 0,
    buildCost: { sugar: 200, bricks: 480 },
    buildSeconds: 180,
    upgradeBricks: 600,
    maxLevel: 5,
    effect: { kind: "research", percentPerLevel: 20 },
  },
  lysosome: {
    tier: 7,
    buildCost: { sugar: 160, bricks: 480 },
    buildSeconds: 150,
    upgradeBricks: 480,
    maxLevel: 5,
    effect: { kind: "bonus", stat: "huntProteins", percentPerLevel: 10 },
  },
  receptor: {
    tier: 5,
    buildCost: { sugar: 90, bricks: 160 },
    buildSeconds: 90,
    upgradeBricks: 240,
    maxLevel: 5,
    effect: { kind: "spy", spiesPerLevel: 2 },
  },
} as const;
