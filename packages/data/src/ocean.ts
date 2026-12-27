/**
 * L'océan : son schéma et ses chiffres, à part de `schema.ts` et de `balance.ts`, qui les
 * reprennent sous `ocean`. Tout changement de chiffre se note dans docs/equilibrage/journal.md.
 */
import { z } from "zod/mini";

const positiveInt = z.int().check(z.positive());
const nonNegativeInt = z.int().check(z.nonnegative());

/**
 * L'océan : un disque. On naît au bord, dans les abysses ; la terre ferme est au centre.
 * Les zones sont rangées de la plus profonde à la plus proche de la surface.
 */
export const OceanSchema = z.strictObject({
  /** Palier où le joueur découvre l'océan. */
  tier: positiveInt,
  /** Rayon de la terre ferme, au centre, en cases. */
  landRadius: positiveInt,
  /** Profondeur au rivage de la terre ferme, en mètres. */
  shoreDepth: nonNegativeInt,
  zones: z
    .array(
      z.strictObject({
        /** Rayon extérieur de la zone, en cases. */
        outer: positiveInt,
        /** Profondeur au bord extérieur, en mètres. */
        depth: positiveInt,
        /** Écart entre deux organismes voisins, en cases. */
        pitch: z.int().check(z.gte(3)),
        /** Jour de saison où la zone s'ouvre. */
        openDay: positiveInt,
        /** Richesse des gisements et du butin, en pourcentage de celle des abysses. */
        richPercent: positiveInt,
        /** Force des gardes, en pourcentage de celle des abysses. */
        guardPercent: positiveInt,
        /** Nombre d'organismes qui y trouvent une place. */
        entrants: positiveInt,
      }),
    )
    .check(z.minLength(2)),
  /** Les organismes simulés montent dans une zone étalés sur ce nombre de jours. */
  riseSpreadDays: positiveInt,
  /** Un « pas » de trajet d'attaque vaut ce nombre de cases. */
  cellsPerStep: positiveInt,
  /** Les gisements : communs à tous, ils se vident puis d'autres apparaissent ailleurs. */
  deposit: z.strictObject({
    /** Côté des secteurs qui portent chacun au plus un gisement, en cases. */
    sector: positiveInt,
    chancePercent: z.int().check(z.gte(1), z.lte(100)),
    /** Durée d'un cycle : un gisement neuf peut apparaître dans le secteur à chaque cycle. */
    epochHours: positiveInt,
    /** Un gisement est vidé par les autres en une part du cycle, au moins celle-ci. */
    minLifePercent: z.int().check(z.gte(10), z.lte(100)),
    /** Un gisement neuf contient ce nombre de chargements. */
    loads: positiveInt,
    /** Un chargement dans les abysses, par sorte de gisement. */
    load: z.strictObject({
      sugarCluster: positiveInt,
      debris: positiveInt,
      carcass: positiveInt,
    }),
    /** Part des gisements de sucre, puis de briques ; le reste donne des protéines. */
    sugarPercent: z.int().check(z.gte(1), z.lte(98)),
    bricksPercent: z.int().check(z.gte(1), z.lte(98)),
    energy: positiveInt,
    /** Durée de trajet par case, aller simple. */
    secondsPerCell: positiveInt,
    minSeconds: positiveInt,
    /** En dessous de ce pourcentage d'un chargement, la récolte auto va d'abord ailleurs (QV-13). */
    autoMinPercent: z.int().check(z.gte(1), z.lte(100)),
  }),
  /** Prix pour remonter dans la zone suivante : une ligne par frontière. */
  migrate: z.array(
    z.strictObject({ sugar: positiveInt, bricks: positiveInt, proteins: positiveInt }),
  ),
  /**
   * Le petit déplacement dans sa zone (R-141, spécification partie 9) : lent, payé au départ,
   * sans limite de distance ni de nombre.
   */
  move: z.strictObject({
    /** Traverser sa zone d'un bout à l'autre (son diamètre extérieur) dure ce nombre d'heures. */
    crossHours: positiveInt,
    /** Ce que coûte une case parcourue, par zone (même ordre que `zones`). */
    perCell: z.array(z.strictObject({ sugar: positiveInt, bricks: positiveInt })),
    /** Une case est libre quand aucun organisme n'est à moins de ce nombre de cases. */
    clearance: positiveInt,
    /** Arrivé sur une case prise entre-temps : on cherche une case libre jusqu'à cette distance. */
    searchCells: positiveInt,
  }),
  friend: z
    .strictObject({ nearCells: positiveInt, farCells: positiveInt })
    .check(z.refine(({ nearCells, farCells }) => nearCells < farCells)),
  /**
   * Les eaux riches : dans chaque zone, quelques grands secteurs ronds où les gisements sont
   * plus chargés. Ils changent de place chaque semaine de la saison ; les mêmes pour tout un monde.
   */
  richWaters: z.strictObject({
    /** Secteurs par zone. */
    sectors: positiveInt,
    /** Part de l'anneau de la zone que les secteurs couvrent ensemble, en pourcentage. */
    coverPercent: z.int().check(z.gte(1), z.lte(50)),
    /** Charge d'un gisement né dans un secteur riche, en pourcentage de la charge ordinaire. */
    loadPercent: z.int().check(z.gte(101), z.lte(400)),
    /** Les secteurs changent de place tous les tant de jours de saison. */
    days: positiveInt,
  }),
});

/** Les chiffres de l'océan, validés avec le reste de l'équilibrage (`BALANCE.ocean`). */
export const OCEAN = {
  tier: 6,
  landRadius: 24,
  shoreDepth: 0,
  zones: [
    {
      outer: 140,
      depth: 6000,
      pitch: 5,
      openDay: 1,
      richPercent: 100,
      guardPercent: 100,
      entrants: 500,
    },
    {
      outer: 110,
      depth: 4000,
      pitch: 4,
      openDay: 6,
      richPercent: 140,
      guardPercent: 130,
      entrants: 475,
    },
    {
      outer: 84,
      depth: 1000,
      pitch: 4,
      openDay: 12,
      richPercent: 190,
      guardPercent: 170,
      entrants: 430,
    },
    {
      outer: 58,
      depth: 200,
      pitch: 4,
      openDay: 18,
      richPercent: 250,
      guardPercent: 220,
      entrants: 370,
    },
  ],
  riseSpreadDays: 5,
  cellsPerStep: 8,
  deposit: {
    sector: 8,
    chancePercent: 60,
    epochHours: 8,
    minLifePercent: 40,
    loads: 12,
    load: { sugarCluster: 300, debris: 100, carcass: 20 },
    sugarPercent: 45,
    bricksPercent: 40,
    energy: 2,
    secondsPerCell: 12,
    minSeconds: 60,
    /**
     * La récolte auto passe après les autres un gisement qui ne remplirait pas ce pourcentage d'un
     * chargement (QV-13) : elle ne part pas pour presque rien quand mieux est à portée.
     */
    autoMinPercent: 50,
  },
  migrate: [
    { sugar: 300, bricks: 150, proteins: 40 },
    { sugar: 450, bricks: 300, proteins: 90 },
    { sugar: 600, bricks: 450, proteins: 160 },
  ],
  move: {
    crossHours: 6,
    // Six heures de production nette d’un robot qui vient dix fois par jour, divisées par le
    // diamètre de la zone (journal, 03/12/2026 ; remesurées avec les coûts de RA-03, 08/12/2026 ;
    // zone 3, sucre : remesuré après le lot 3, 14/12/2026 ; zones 0 et 2, sucre : remesurés avec
    // la grille des gènes, 15/12/2026, ADR 0112 ; zone 0, briques : remesurées avec les coffres
    // et les recherches à vingt niveaux, 19/12/2026, ADR 0145 ; zone 3, sucre : 490 pour repasser
    // au-dessus du plancher de 4 h du test avec les rangs 13 à 20 à ×1,26, puis 550 avec les durées
    // qui se multiplient (3,67 h à 490 mesurées, 4,12 h à 550), accepté par le propriétaire le
    // 21/12/2026, ADR 0145).
    perCell: [
      { sugar: 76, bricks: 270 },
      { sugar: 165, bricks: 420 },
      { sugar: 330, bricks: 795 },
      { sugar: 550, bricks: 1405 },
    ],
    clearance: 2,
    searchCells: 10,
  },
  friend: { nearCells: 25, farCells: 60 },
  richWaters: { sectors: 3, coverPercent: 13, loadPercent: 150, days: 7 },
} satisfies z.input<typeof OceanSchema>;
