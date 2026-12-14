/**
 * Les bâtiments de la cellule (sortis de balance.ts, au-dessus du plafond de lignes) : dix
 * organites d’origine et quatre venus avec l’ADR 0104 (Réticulum, Plasmide, Symbiosome,
 * Jonctions). Validés avec tout l’équilibrage par `BalanceSchema`.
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
    // Il commande les autres (plafond, file des chantiers) ; il n’exprime plus les évolutions,
    // parties au Plasmide (ADR 0104, décision 5A).
    effect: { kind: "command" },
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
  // Le carnet des gènes : les mutations, le génome, les évolutions. Chaque niveau au-delà du
  // premier fait baisser le prix des mutations.
  plasmid: {
    tier: 4,
    buildCost: { sugar: 40, bricks: 20 },
    buildSeconds: 90,
    upgradeBricks: 240,
    maxLevel: 5,
    effect: { kind: "genome", mutationCostPercentPerLevel: -3 },
  },
  // Le laboratoire : la recherche militaire. Chaque niveau au-delà du premier accélère les
  // recherches qui prennent du temps (le pourcentage qu’avait le Noyau).
  reticulum: {
    tier: 8,
    buildCost: { sugar: 180, bricks: 480 },
    buildSeconds: 150,
    upgradeBricks: 480,
    maxLevel: 5,
    effect: { kind: "research", percentPerLevel: 20 },
  },
  // L’hôtel du héros : le compagnon. Chaque niveau au-delà du premier donne de l’attaque aux
  // cellules filles, tant qu’un compagnon les mène.
  symbiosome: {
    tier: 8,
    buildCost: { sugar: 160, bricks: 480 },
    buildSeconds: 150,
    upgradeBricks: 480,
    maxLevel: 5,
    effect: { kind: "companion", attackPercentPerLevel: 2 },
  },
  // L’ambassade : l’alliance. Chaque niveau au-delà du premier ajoute un don par jour et
  // allonge l’aide reçue sur un chantier.
  junctions: {
    tier: 9,
    buildCost: { sugar: 200, bricks: 480 },
    buildSeconds: 180,
    upgradeBricks: 480,
    maxLevel: 5,
    effect: { kind: "embassy", donationsPerLevel: 1, helpPercentPerLevel: 1 },
  },
} as const;
