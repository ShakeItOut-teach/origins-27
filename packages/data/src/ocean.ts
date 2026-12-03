/**
 * L'océan : son schéma et ses chiffres, à part de `schema.ts` et de `balance.ts`, qui les
 * reprennent sous `ocean`. Tout changement de chiffre se note dans docs/equilibrage/journal.md.
 */
import { z } from "zod";

const positiveInt = z.number().int().positive();
const nonNegativeInt = z.number().int().nonnegative();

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
        pitch: z.number().int().min(3),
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
    .min(2),
  /** Les organismes simulés montent dans une zone étalés sur ce nombre de jours. */
  riseSpreadDays: positiveInt,
  /** Un « pas » de trajet d'attaque vaut ce nombre de cases. */
  cellsPerStep: positiveInt,
  /** Les gisements : communs à tous, ils se vident puis d'autres apparaissent ailleurs. */
  deposit: z.strictObject({
    /** Côté des secteurs qui portent chacun au plus un gisement, en cases. */
    sector: positiveInt,
    chancePercent: z.number().int().min(1).max(100),
    /** Durée d'un cycle : un gisement neuf peut apparaître dans le secteur à chaque cycle. */
    epochHours: positiveInt,
    /** Un gisement est vidé par les autres en une part du cycle, au moins celle-ci. */
    minLifePercent: z.number().int().min(10).max(100),
    /** Un gisement neuf contient ce nombre de chargements. */
    loads: positiveInt,
    /** Un chargement dans les abysses, par sorte de gisement. */
    load: z.strictObject({
      sugarCluster: positiveInt,
      debris: positiveInt,
      carcass: positiveInt,
    }),
    /** Part des gisements de sucre, puis de briques ; le reste donne des protéines. */
    sugarPercent: z.number().int().min(1).max(98),
    bricksPercent: z.number().int().min(1).max(98),
    energy: positiveInt,
    /** Durée de trajet par case, aller simple. */
    secondsPerCell: positiveInt,
    minSeconds: positiveInt,
  }),
  /** Prix pour remonter dans la zone suivante : une ligne par frontière. */
  migrate: z.array(
    z.strictObject({ sugar: positiveInt, bricks: positiveInt, proteins: positiveInt }),
  ),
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
  },
  migrate: [
    { sugar: 300, bricks: 150, proteins: 40 },
    { sugar: 450, bricks: 300, proteins: 90 },
    { sugar: 600, bricks: 450, proteins: 160 },
  ],
} satisfies z.input<typeof OceanSchema>;
