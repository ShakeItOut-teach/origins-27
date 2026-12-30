import { z } from "zod/mini";
import { CurveSchema } from "./curve";
import { CONTEST_THEME_IDS, SEASON_DAYS } from "./ids";
import { descends } from "./league";

const positiveInt = z.int().check(z.positive());

const PRIZES = z.strictObject({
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
});

const CALENDAR = {
  openings: z.array(positiveInt).check(z.minLength(1)),
  restFrom: positiveInt,
  themes: z.array(z.enum(CONTEST_THEME_IDS)),
  eveFrom: positiveInt,
};

interface Calendar {
  readonly openings: readonly number[];
  readonly restFrom: number;
  readonly themes: readonly string[];
}

const holds = ({ openings, restFrom, themes }: Calendar): boolean =>
  [...openings, restFrom].every(
    (day, index, days) => index === 0 || day > (days[index - 1] ?? 0),
  ) &&
  restFrom <= SEASON_DAYS &&
  themes.length === openings.length;

const HOLDS = {
  message: "les concours se suivent, chacun a son thème, et tous paient avant la fermeture",
};

export const ContestSchema = z
  .strictObject({
    tier: positiveInt,
    top: positiveInt,
    calendar: z.strictObject(CALENDAR).check(z.refine(holds, HOLDS)),
    prizes: PRIZES,
    slain: z.strictObject({
      bestWins: positiveInt,
      humanWins: positiveInt,
      specimens: CurveSchema,
    }),
    earlier: z.array(
      z
        .strictObject({
          ...CALENDAR,
          before: positiveInt,
          former: z.strictObject({ until: positiveInt, prizes: PRIZES }),
          loot: CurveSchema,
        })
        .check(z.refine(holds, HOLDS)),
    ),
  })
  .check(
    z.refine(
      ({ prizes, earlier, top }) =>
        [prizes, ...earlier.map(({ former }) => former.prizes)].every(
          ({ rewards }) => rewards.at(-1)?.toRank === top,
        ),
      { message: "les récompenses vont jusqu'à la dernière place payée" },
    ),
    z.refine(
      ({ prizes, earlier, top }) =>
        [prizes, ...earlier.map(({ former }) => former.prizes)].every(
          ({ topChests }) => topChests.length <= top,
        ),
      { message: "un rang sans récompense n'a pas de coffre" },
    ),
    z.refine(({ earlier }) => descends(earlier.map(({ before }) => -before)), {
      message: "les saisons passées vont de la plus ancienne à la plus récente",
    }),
  );

export type ContestPrizes = z.infer<typeof PRIZES>;

export const CONTEST: z.infer<typeof ContestSchema> = {
  tier: 7,
  top: 50,
  calendar: {
    openings: [3, 6, 9, 12, 15, 18, 21, 24],
    restFrom: 27,
    themes: ["loot", "power", "slain", "loot", "power", "slain", "loot", "power"],
    eveFrom: 1,
  },
  prizes: {
    rewards: [
      { toRank: 1, boosts: 4, productionHours: 5, proteins: 110 },
      { toRank: 3, boosts: 2, productionHours: 4, proteins: 75 },
      { toRank: 10, boosts: 2, productionHours: 4, proteins: 45 },
      { toRank: 25, boosts: 1, productionHours: 3, proteins: 20 },
      { toRank: 50, boosts: 1, productionHours: 2, proteins: 10 },
    ],
    topChests: [10, 8, 7, 6, 5, 4, 3, 2, 1],
  },
  slain: {
    bestWins: 6,
    humanWins: 1,
    specimens: [
      [1, 0],
      [4, 40],
      [9, 320],
      [13, 950],
      [19, 3300],
      [27, 9000],
    ],
  },
  earlier: [
    {
      before: Date.UTC(2026, 11, 23),
      openings: [1, 8, 11, 14, 17, 20, 23],
      restFrom: 26,
      themes: ["power", "troops", "loot", "power", "slain", "loot", "power"],
      eveFrom: 2,
      former: {
        until: 2,
        prizes: {
          rewards: [
            { toRank: 1, boosts: 10, productionHours: 8, proteins: 300 },
            { toRank: 3, boosts: 6, productionHours: 7, proteins: 200 },
            { toRank: 10, boosts: 4, productionHours: 6, proteins: 120 },
            { toRank: 25, boosts: 2, productionHours: 4, proteins: 60 },
            { toRank: 50, boosts: 1, productionHours: 2, proteins: 30 },
          ],
          topChests: [10, 8, 7, 6, 5, 4, 3, 2, 1],
        },
      },
      loot: [
        [1, 0],
        [4, 300],
        [9, 2000],
        [10, 2750],
        [13, 21500],
        [19, 91500],
        [27, 241500],
      ],
    },
  ],
};
