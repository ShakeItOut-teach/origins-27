import { z } from "zod/mini";
import { RANKING_IDS } from "./ids";
import { descends } from "./league";

const positiveInt = z.int().check(z.positive());

export const ContestSchema = z
  .strictObject({
    tier: positiveInt,
    days: positiveInt,
    top: positiveInt,
    themes: z.array(z.enum(RANKING_IDS)).check(z.minLength(1)),
    rewards: z
      .array(
        z.strictObject({
          toRank: positiveInt,
          boosts: positiveInt,
          productionHours: positiveInt,
          proteins: positiveInt,
        }),
      )
      .check(
        z.refine(
          (bands) =>
            new Set(bands.map(({ toRank }) => toRank)).size === bands.length &&
            descends(bands.map(({ toRank }) => -toRank)) &&
            descends(bands.map(({ boosts }) => boosts)) &&
            descends(bands.map(({ productionHours }) => productionHours)) &&
            descends(bands.map(({ proteins }) => proteins)),
          { message: "un meilleur rang du concours ne reçoit jamais moins" },
        ),
      ),
    topChests: z
      .array(positiveInt)
      .check(z.refine(descends, { message: "un meilleur rang ne donne jamais moins de coffres" })),
  })
  .check(
    z.refine(({ rewards, top }) => rewards.at(-1)?.toRank === top, {
      message: "les récompenses vont jusqu'à la dernière place payée",
    }),
    z.refine(({ topChests, top }) => topChests.length <= top, {
      message: "un rang sans récompense n'a pas de coffre",
    }),
  );

export const CONTEST: z.infer<typeof ContestSchema> = {
  tier: 7,
  days: 7,
  top: 50,
  themes: ["power", "troops", "loot", "power"],
  rewards: [
    { toRank: 1, boosts: 10, productionHours: 8, proteins: 300 },
    { toRank: 3, boosts: 6, productionHours: 7, proteins: 200 },
    { toRank: 10, boosts: 4, productionHours: 6, proteins: 120 },
    { toRank: 25, boosts: 2, productionHours: 4, proteins: 60 },
    { toRank: 50, boosts: 1, productionHours: 2, proteins: 30 },
  ],
  topChests: [10, 8, 7, 6, 5, 4, 3, 2, 1],
};
