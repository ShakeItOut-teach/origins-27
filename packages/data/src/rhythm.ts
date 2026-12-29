import { z } from "zod/mini";

const Bounds = z.array(z.int().check(z.gte(1), z.lte(100))).check(
  z.minLength(1),
  z.maxLength(8),
  z.refine((bounds) => bounds.every((bound, at) => at === 0 || bound > (bounds[at - 1] ?? 0))),
);

export const RhythmRulesSchema = z
  .strictObject({
    keepDays: z.int().check(z.gte(1), z.lte(30)),
    batch: z.int().check(z.gte(1), z.lte(1000)),
    shownDays: z.int().check(z.gte(1), z.lte(30)),
    fewReturns: z.int().check(z.gte(1), z.lte(1000)),
    pauseHours: Bounds,
    equalShares: Bounds,
    playedHours: Bounds,
  })
  .check(z.refine((rules) => rules.shownDays < rules.keepDays));
export type RhythmRules = z.infer<typeof RhythmRulesSchema>;

export const RHYTHM: RhythmRules = RhythmRulesSchema.parse({
  keepDays: 30,
  batch: 250,
  shownDays: 7,
  fewReturns: 10,
  pauseHours: [2, 4, 6, 8],
  equalShares: [25, 50, 75],
  playedHours: [6, 12, 18],
});

export const RHYTHM_COUNT = { p_limite: RHYTHM.batch, p_garder_jours: RHYTHM.keepDays } as const;

export const RhythmRequestSchema = z.strictObject({ rythmes: z.literal(true) });
export type RhythmRequest = z.infer<typeof RhythmRequestSchema>;

const Day = z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/));
const Count = z.int().check(z.gte(0));
const ranges = (bounds: readonly number[]) => z.array(Count).check(z.length(bounds.length + 1));

export const RhythmTableSchema = z.object({
  premier: Day,
  dernier: Day,
  comptes: Count,
  absents: Count,
  nouveaux: Count,
  pauses: ranges(RHYTHM.pauseHours),
  peu: Count,
  egaux: ranges(RHYTHM.equalShares),
  heures: ranges(RHYTHM.playedHours),
});
export type RhythmTable = z.infer<typeof RhythmTableSchema>;

export const RhythmReadSchema = z.union([RhythmTableSchema, z.object({ attendu: Day })]);
export type RhythmRead = z.infer<typeof RhythmReadSchema>;
