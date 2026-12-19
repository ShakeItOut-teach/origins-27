/**
 * Les évolutions que le Plasmide exprime (sorties de balance.ts, au-dessus du plafond de lignes),
 * reprises sous `evolutions` et validées avec tout l’équilibrage par `BalanceSchema`.
 * Tout changement se note dans docs/equilibrage/journal.md, avec la mesure avant et après.
 */
export const EVOLUTIONS = {
  venom: {
    branch: "combat",
    stat: "attack",
    percentPerLevel: 4,
    cost: { sugar: 150, bricks: 320, proteins: 25 },
    seconds: 600,
  },
  frenzy: {
    branch: "combat",
    stat: "trainTime",
    percentPerLevel: -5,
    cost: { sugar: 150, bricks: 320, proteins: 25 },
    seconds: 600,
  },
  plunder: {
    branch: "combat",
    stat: "carry",
    percentPerLevel: 8,
    cost: { sugar: 150, bricks: 320, proteins: 25 },
    seconds: 600,
  },
  pursuit: {
    branch: "combat",
    stat: "travelTime",
    percentPerLevel: -4,
    cost: { sugar: 150, bricks: 320, proteins: 25 },
    seconds: 600,
  },
  shell: {
    branch: "defense",
    stat: "defense",
    percentPerLevel: 6,
    cost: { sugar: 120, bricks: 480, proteins: 15 },
    seconds: 600,
  },
  frugal: {
    branch: "defense",
    stat: "upkeep",
    percentPerLevel: -3,
    cost: { sugar: 120, bricks: 480, proteins: 15 },
    seconds: 600,
  },
  reserve: {
    branch: "defense",
    stat: "storage",
    percentPerLevel: 10,
    cost: { sugar: 120, bricks: 480, proteins: 15 },
    seconds: 600,
  },
  repair: {
    branch: "defense",
    stat: "buildTime",
    percentPerLevel: -5,
    cost: { sugar: 120, bricks: 480, proteins: 15 },
    seconds: 600,
  },
  enzymes: {
    branch: "harvest",
    stat: "sugarProduction",
    percentPerLevel: 6,
    cost: { sugar: 140, bricks: 400, proteins: 15 },
    seconds: 600,
  },
  synthesis: {
    branch: "harvest",
    stat: "bricksProduction",
    percentPerLevel: 5,
    cost: { sugar: 140, bricks: 400, proteins: 15 },
    seconds: 600,
  },
  foraging: {
    branch: "harvest",
    stat: "gather",
    percentPerLevel: 8,
    cost: { sugar: 140, bricks: 400, proteins: 15 },
    seconds: 600,
  },
  digestion: {
    branch: "harvest",
    stat: "huntProteins",
    percentPerLevel: 6,
    cost: { sugar: 140, bricks: 400, proteins: 15 },
    seconds: 600,
  },
  // La force des héros, place par place (propriétaire, 19/12/2026) : +5 % par niveau.
  ferocity: {
    branch: "combat",
    stat: "heroAttack",
    percentPerLevel: 5,
    cost: { sugar: 300, bricks: 600, proteins: 3 },
    seconds: 1800,
  },
  rampart: {
    branch: "defense",
    stat: "heroDefense",
    percentPerLevel: 5,
    cost: { sugar: 300, bricks: 600, proteins: 3 },
    seconds: 1800,
  },
  current: {
    branch: "harvest",
    stat: "heroSpeed",
    percentPerLevel: 5,
    cost: { sugar: 300, bricks: 600, proteins: 3 },
    seconds: 1800,
  },
} as const;
