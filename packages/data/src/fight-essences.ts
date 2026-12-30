import { z } from "zod/mini";
import { HERO_RARITIES } from "./heroes";

export const ESSENCE_SOURCES = ["revenge", "leviathan", "newFoe", "repelled"] as const;
export type EssenceSource = (typeof ESSENCE_SOURCES)[number];

const positiveInt = z.int().check(z.positive());
const GainSchema = z.strictObject({ essences: positiveInt, perDay: positiveInt });

const FightEssencesShape = z.strictObject({
  gains: z.strictObject({
    revenge: GainSchema,
    leviathan: GainSchema,
    newFoe: GainSchema,
    repelled: GainSchema,
  }),
  revengeHours: positiveInt.check(z.lte(24)),
  highestRarity: z.enum(HERO_RARITIES),
});
type FightEssences = z.infer<typeof FightEssencesShape>;

function revengePaysMost({ gains }: FightEssences): boolean {
  return ESSENCE_SOURCES.every(
    (source) => source === "revenge" || gains[source].essences < gains.revenge.essences,
  );
}

export const FightEssencesSchema = FightEssencesShape.check(
  z.refine(revengePaysMost, "se venger rapporte plus que tout autre combat"),
  z.refine(({ highestRarity }) => highestRarity !== "mythic", "un Mythique ne se suit pas"),
);

export const FIGHT_ESSENCES: FightEssences = FightEssencesSchema.parse({
  gains: {
    revenge: { essences: 4, perDay: 1 },
    leviathan: { essences: 3, perDay: 1 },
    newFoe: { essences: 2, perDay: 2 },
    repelled: { essences: 1, perDay: 2 },
  },
  revengeHours: 24,
  highestRarity: "legendary",
});
