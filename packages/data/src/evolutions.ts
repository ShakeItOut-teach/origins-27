const FIRST_LEVEL = {
  cost: { sugar: 400, bricks: 580, proteins: 2 },
  seconds: 1800,
} as const;

export const EVOLUTIONS = {
  venom: {
    branch: "combat",
    stat: "attack",
    percentPerLevel: 4,
    ...FIRST_LEVEL,
  },
  frenzy: {
    branch: "combat",
    stat: "trainTime",
    percentPerLevel: -3,
    ...FIRST_LEVEL,
  },
  plunder: {
    branch: "combat",
    stat: "carry",
    percentPerLevel: 8,
    ...FIRST_LEVEL,
  },
  pursuit: {
    branch: "combat",
    stat: "travelTime",
    percentPerLevel: -3,
    ...FIRST_LEVEL,
  },
  shell: {
    branch: "defense",
    stat: "defense",
    percentPerLevel: 5,
    ...FIRST_LEVEL,
  },
  frugal: {
    branch: "defense",
    stat: "upkeep",
    percentPerLevel: -3,
    ...FIRST_LEVEL,
  },
  reserve: {
    branch: "defense",
    stat: "storage",
    percentPerLevel: 10,
    ...FIRST_LEVEL,
  },
  repair: {
    branch: "defense",
    stat: "buildTime",
    percentPerLevel: -3,
    ...FIRST_LEVEL,
  },
  enzymes: {
    branch: "harvest",
    stat: "sugarProduction",
    percentPerLevel: 6,
    ...FIRST_LEVEL,
  },
  synthesis: {
    branch: "harvest",
    stat: "bricksProduction",
    percentPerLevel: 5,
    ...FIRST_LEVEL,
  },
  foraging: {
    branch: "harvest",
    stat: "gather",
    percentPerLevel: 8,
    ...FIRST_LEVEL,
  },
  digestion: {
    branch: "harvest",
    stat: "huntProteins",
    percentPerLevel: 6,
    ...FIRST_LEVEL,
  },
  // La force des héros, place par place (propriétaire, 19/12/2026) : 5 % par niveau en moyenne
  // jusqu'au niveau 12 (60 %), sur la courbe de research (ADR 0145).
  ferocity: {
    branch: "combat",
    stat: "heroAttack",
    percentPerLevel: 5,
    ...FIRST_LEVEL,
  },
  rampart: {
    branch: "defense",
    stat: "heroDefense",
    percentPerLevel: 5,
    ...FIRST_LEVEL,
  },
  current: {
    branch: "harvest",
    stat: "heroSpeed",
    percentPerLevel: 5,
    ...FIRST_LEVEL,
  },
} as const;
