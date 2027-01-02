import { z } from "zod/mini";
import type { STAT_IDS } from "./ids";

export const HERO_POWERS = ["critical", "dodge", "jaws"] as const;
export type HeroPowerId = (typeof HERO_POWERS)[number];

export const POWER_STATS = [
  "attack",
  "defense",
  "losses",
  "carry",
  "huntProteins",
  "gather",
] as const satisfies readonly (typeof STAT_IDS)[number][];

const PowerSchema = z.array(
  z.strictObject({
    stat: z.enum(POWER_STATS),
    percent: z.int().check(z.gte(-50), z.lte(50)),
    perStar: z.int().check(z.gte(-5), z.lte(5)),
  }),
);

export const PowersSchema = z.strictObject(
  Object.fromEntries(HERO_POWERS.map((id) => [id, PowerSchema])) as Record<
    HeroPowerId,
    typeof PowerSchema
  >,
);

type Powers = z.infer<typeof PowersSchema>;

interface PowerRules {
  readonly powers: Powers;
  readonly maxStars: number;
  readonly maxPowerPercent: number;
  readonly heroes: Readonly<
    Record<
      string,
      {
        readonly rarity: string;
        readonly unique: object | null;
        readonly power: HeroPowerId | null;
      }
    >
  >;
}

const POWER_RARITIES: readonly string[] = ["legendary", "mythic"];

export function powersForTheRarest(rules: PowerRules): boolean {
  return Object.values(rules.heroes).every(({ rarity, unique, power }) => {
    return POWER_RARITIES.includes(rarity)
      ? power !== null && unique === null
      : power === null && unique !== null;
  });
}

export function powersGrowUnderTheirCap(rules: PowerRules): boolean {
  return HERO_POWERS.every((id) => {
    const effects = rules.powers[id];
    const stats = new Set(effects.map(({ stat }) => stat));
    return (
      effects.length > 0 &&
      stats.size === effects.length &&
      effects.every(({ percent, perStar }) => {
        const top = percent + perStar * rules.maxStars;
        return percent * perStar > 0 && Math.abs(top) <= rules.maxPowerPercent;
      })
    );
  });
}

export function rarerPowersAreStronger(rules: PowerRules): boolean {
  const of = (rarity: string) =>
    Object.values(rules.heroes).flatMap(({ rarity: own, power }) => {
      return own === rarity && power !== null ? [rules.powers[power]] : [];
    });
  return of("mythic").every((mythic) =>
    of("legendary").every(
      (legendary) =>
        mythic.length > legendary.length &&
        legendary.every(({ stat, percent, perStar }) => {
          const same = mythic.find((effect) => effect.stat === stat);
          return (
            same === undefined ||
            (Math.abs(same.percent) > Math.abs(percent) &&
              Math.abs(same.perStar) >= Math.abs(perStar))
          );
        }),
    ),
  );
}

export const POWERS: Powers = {
  critical: [{ stat: "attack", percent: 10, perStar: 1 }],
  dodge: [{ stat: "losses", percent: -15, perStar: -1 }],
  jaws: [
    { stat: "attack", percent: 15, perStar: 1 },
    { stat: "losses", percent: -20, perStar: -1 },
  ],
};
