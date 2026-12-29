import { z } from "zod/mini";
import { CurveSchema } from "./curve";

const positiveInt = z.int().check(z.positive());

export function descends(values: readonly number[]): boolean {
  return values.every((value, index) => index === 0 || value <= (values[index - 1] ?? 0));
}

export const LeaguesSchema = z
  .array(
    z.strictObject({
      topPercent: z.int().check(z.gte(1), z.lte(100)),
      proteins: positiveInt,
    }),
  )
  .check(
    z.minLength(2),
    z.refine(
      (leagues) =>
        leagues.at(-1)?.topPercent === 100 &&
        new Set(leagues.map(({ topPercent }) => topPercent)).size === leagues.length &&
        descends(leagues.map(({ topPercent }) => -topPercent)) &&
        descends(leagues.map(({ proteins }) => proteins)),
      { message: "les ligues vont de la plus haute à la plus basse, jusqu'à 100 %" },
    ),
  );

export const LeagueRewardSchema = z.strictObject({
  productionHours: positiveInt,
  sugarPerHour: CurveSchema.check(
    z.refine((points) => descends(points.map(([, sugar]) => -sugar)), {
      message: "plus de puissance ne produit jamais moins",
    }),
  ),
  bricksPercent: z.int().check(z.gte(1), z.lte(100)),
  topChests: z
    .array(positiveInt)
    .check(z.refine(descends, { message: "un meilleur rang ne donne jamais moins de coffres" })),
});

export const LEAGUES: z.infer<typeof LeaguesSchema> = [
  { topPercent: 1, proteins: 30 },
  { topPercent: 5, proteins: 20 },
  { topPercent: 15, proteins: 15 },
  { topPercent: 35, proteins: 11 },
  { topPercent: 65, proteins: 8 },
  { topPercent: 100, proteins: 5 },
];

export const LEAGUE_REWARD: z.infer<typeof LeagueRewardSchema> = {
  productionHours: 2,
  sugarPerHour: [
    [0, 2_200],
    [500, 6_000],
    [1_000, 7_000],
    [2_000, 9_500],
    [5_000, 16_500],
    [10_000, 28_000],
    [20_000, 42_000],
    [40_000, 62_000],
    [80_000, 82_000],
    [160_000, 103_000],
    [230_000, 115_000],
  ],
  bricksPercent: 38,
  topChests: [5, 4, 3, 2, 1],
};
