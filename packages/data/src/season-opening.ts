import { z } from "zod/mini";

export const SeasonOpeningSchema = z.strictObject({
  keepDays: z.int().check(z.gte(30), z.lte(400)),
  purgeBatch: z.int().check(z.gte(1), z.lte(10_000)),
  worldSeeds: z
    .array(z.int().check(z.gte(1), z.lte(2_147_483_647)))
    .check(z.minLength(1), z.maxLength(100)),
});

export const SEASON_OPENING = SeasonOpeningSchema.parse({
  keepDays: 30,
  purgeBatch: 500,
  worldSeeds: [22, 44, 55, 11, 66, 88, 77, 33],
});
