import { z } from "zod/mini";
import type { STAT_IDS } from "./ids";

export const HERO_POWERS = [
  "critical",
  "dodge",
  "sprint",
  "scales",
  "jaws",
  "sail",
  "colossus",
] as const;
export type HeroPowerId = (typeof HERO_POWERS)[number];

export const POWER_STATS = [
  "attack",
  "defense",
  "losses",
  "travelTime",
  "carry",
  "huntProteins",
  "gather",
] as const satisfies readonly (typeof STAT_IDS)[number][];

export const PowerSchema = z.strictObject({
  id: z.enum(HERO_POWERS),
  effects: z.array(
    z.strictObject({
      stat: z.enum(POWER_STATS),
      percent: z.int().check(z.gte(-50), z.lte(50)),
      perStar: z.int().check(z.gte(-5), z.lte(5)),
    }),
  ),
});
export type HeroPower = z.infer<typeof PowerSchema>;
type Effects = HeroPower["effects"];

interface PoweredHero {
  readonly rarity: string;
  readonly role: string;
  readonly unique: object | null;
  readonly power: HeroPower | null;
}

interface PowerRules {
  readonly maxStars: number;
  readonly maxPowerPercent: number;
  readonly heroes: Readonly<Record<string, PoweredHero>>;
}

const POWER_RARITIES: readonly string[] = ["legendary", "mythic"];

const powersOf = (rules: PowerRules): readonly (PoweredHero & { readonly power: HeroPower })[] =>
  Object.values(rules.heroes).flatMap((hero) =>
    hero.power === null ? [] : [{ ...hero, power: hero.power }],
  );

export function powersForTheRarest(rules: PowerRules): boolean {
  return Object.values(rules.heroes).every(({ rarity, unique, power }) =>
    POWER_RARITIES.includes(rarity)
      ? power !== null && unique === null
      : power === null && unique !== null,
  );
}

export function powersGrowUnderTheirCap(rules: PowerRules): boolean {
  return powersOf(rules).every(({ power: { effects } }) => {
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

export function samePowerSameStats(rules: PowerRules): boolean {
  const shape = ({ effects }: HeroPower) => effects.map(({ stat }) => stat).join();
  const all = powersOf(rules).map(({ power }) => power);
  return all.every((one) =>
    all.every((other) => one.id !== other.id || shape(one) === shape(other)),
  );
}

const weight = (effects: Effects): number =>
  effects.reduce((sum, { percent }) => sum + Math.abs(percent), 0);

const strictlyAbove = (mythic: Effects, legendary: Effects): boolean =>
  mythic.length >= legendary.length &&
  weight(mythic) > weight(legendary) &&
  legendary.every(({ stat, percent, perStar }) => {
    const same = mythic.find((effect) => effect.stat === stat);
    return (
      same === undefined ||
      (Math.abs(same.percent) > Math.abs(percent) && Math.abs(same.perStar) >= Math.abs(perStar))
    );
  });

export function rarerPowersAreStronger(rules: PowerRules): boolean {
  const of = (rarity: string) =>
    powersOf(rules).flatMap((hero) => (hero.rarity === rarity ? [hero.power.effects] : []));
  return of("mythic").every((mythic) =>
    of("legendary").every((legendary) => strictlyAbove(mythic, legendary)),
  );
}

const covers = (one: Effects, other: Effects): boolean =>
  other.every(({ stat, percent }) =>
    one.some((effect) => effect.stat === stat && Math.abs(effect.percent) >= Math.abs(percent)),
  );

export function noPowerIsOutclassed(rules: PowerRules): boolean {
  const all = powersOf(rules);
  return all.every((one) =>
    all.every(
      (other) =>
        one === other ||
        one.rarity !== other.rarity ||
        one.role !== other.role ||
        !covers(one.power.effects, other.power.effects),
    ),
  );
}
