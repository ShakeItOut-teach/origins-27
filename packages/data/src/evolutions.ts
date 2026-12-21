/**
 * Les évolutions que le Plasmide exprime (sorties de balance.ts, au-dessus du plafond de lignes),
 * reprises sous `evolutions` et validées avec tout l’équilibrage par `BalanceSchema`.
 * Tout changement se note dans docs/equilibrage/journal.md, avec la mesure avant et après.
 *
 * Le grand poste de dépense de la saison (ADR 0145, décision du propriétaire du 19/12/2026 :
 * « mettons les plus cher avec toutes les ressources nécessaires ») : chaque évolution coûte du
 * sucre, des briques et un peu de protéines, ×1,5 à chaque niveau, jusqu’au niveau 20. Le premier
 * niveau coûte 300 de sucre, 600 de briques et 2 protéines, et dure 30 minutes ; le vingtième,
 * environ 665 000, 839 000 et 4 400 : aucune ressource d’un niveau ne coûte plus que
 * `research.maxPrice`, pour que le niveau 20 tienne dans la réserve (propriétaire, 21/12/2026,
 * ADR 0145). Les protéines restent légères : la sortie des eaux en
 * demande 1 200, et seule la chasse en rapporte. Le bonus suit la courbe de `research` : chaque
 * niveau rapporte 12 % de plus que le précédent, et une évolution donne au niveau 12 exactement
 * 12 fois son pourcentage par niveau (propriétaire, 20/12/2026). Les réductions (−3 % par niveau,
 * soit −36 % au niveau 12) s’arrêtent au plancher de −60 %. La Carapace passe de 6 à 5 : avec la
 * courbe, la défense des armées pillardes faisait gagner une lignée défensive à tous les coups au
 * tournoi (ADR 0145).
 */
export const EVOLUTIONS = {
  venom: {
    branch: "combat",
    stat: "attack",
    percentPerLevel: 4,
    cost: { sugar: 300, bricks: 600, proteins: 2 },
    seconds: 1800,
  },
  frenzy: {
    branch: "combat",
    stat: "trainTime",
    percentPerLevel: -3,
    cost: { sugar: 300, bricks: 600, proteins: 2 },
    seconds: 1800,
  },
  plunder: {
    branch: "combat",
    stat: "carry",
    percentPerLevel: 8,
    cost: { sugar: 300, bricks: 600, proteins: 2 },
    seconds: 1800,
  },
  pursuit: {
    branch: "combat",
    stat: "travelTime",
    percentPerLevel: -3,
    cost: { sugar: 300, bricks: 600, proteins: 2 },
    seconds: 1800,
  },
  shell: {
    branch: "defense",
    stat: "defense",
    percentPerLevel: 5,
    cost: { sugar: 300, bricks: 600, proteins: 2 },
    seconds: 1800,
  },
  frugal: {
    branch: "defense",
    stat: "upkeep",
    percentPerLevel: -3,
    cost: { sugar: 300, bricks: 600, proteins: 2 },
    seconds: 1800,
  },
  reserve: {
    branch: "defense",
    stat: "storage",
    percentPerLevel: 10,
    cost: { sugar: 300, bricks: 600, proteins: 2 },
    seconds: 1800,
  },
  repair: {
    branch: "defense",
    stat: "buildTime",
    percentPerLevel: -3,
    cost: { sugar: 300, bricks: 600, proteins: 2 },
    seconds: 1800,
  },
  enzymes: {
    branch: "harvest",
    stat: "sugarProduction",
    percentPerLevel: 6,
    cost: { sugar: 300, bricks: 600, proteins: 2 },
    seconds: 1800,
  },
  synthesis: {
    branch: "harvest",
    stat: "bricksProduction",
    percentPerLevel: 5,
    cost: { sugar: 300, bricks: 600, proteins: 2 },
    seconds: 1800,
  },
  foraging: {
    branch: "harvest",
    stat: "gather",
    percentPerLevel: 8,
    cost: { sugar: 300, bricks: 600, proteins: 2 },
    seconds: 1800,
  },
  digestion: {
    branch: "harvest",
    stat: "huntProteins",
    percentPerLevel: 6,
    cost: { sugar: 300, bricks: 600, proteins: 2 },
    seconds: 1800,
  },
  // La force des héros, place par place (propriétaire, 19/12/2026) : 5 % par niveau en moyenne
  // jusqu'au niveau 12 (60 %), sur la courbe de research (ADR 0145).
  ferocity: {
    branch: "combat",
    stat: "heroAttack",
    percentPerLevel: 5,
    cost: { sugar: 300, bricks: 600, proteins: 2 },
    seconds: 1800,
  },
  rampart: {
    branch: "defense",
    stat: "heroDefense",
    percentPerLevel: 5,
    cost: { sugar: 300, bricks: 600, proteins: 2 },
    seconds: 1800,
  },
  current: {
    branch: "harvest",
    stat: "heroSpeed",
    percentPerLevel: 5,
    cost: { sugar: 300, bricks: 600, proteins: 2 },
    seconds: 1800,
  },
} as const;
