import { z } from "zod/mini";

export { enNameReports } from "./i18n/en/name-reports";
export { frNameReports } from "./i18n/fr/name-reports";
export type { NameReportsTextKey } from "./i18n/fr/name-reports";

const Many = z.int().check(z.gte(1), z.lte(100));
const Days = z.int().check(z.gte(1), z.lte(400));

export const NameReportRulesSchema = z.strictObject({
  perWindow: Many,
  windowHours: z.int().check(z.gte(1), z.lte(720)),
  keepDays: Days,
  shown: Many,
  hiddenMax: z.int().check(z.gte(1), z.lte(500)),
  purgeBatch: z.int().check(z.gte(1), z.lte(1000)),
});
export type NameReportRules = z.infer<typeof NameReportRulesSchema>;

export const NAME_REPORTS: NameReportRules = NameReportRulesSchema.parse({
  perWindow: 10,
  windowHours: 24,
  keepDays: 30,
  shown: 50,
  hiddenMax: 200,
  purgeBatch: 200,
});

export const NAME_REPORT_GESTURES = {
  reported: "nameReported",
  kept: "nameKept",
  withdrawn: "nameWithdrawn",
  refused: "nameWithdrawnAsked",
} as const;
export type NameReportGesture = (typeof NAME_REPORT_GESTURES)[keyof typeof NAME_REPORT_GESTURES];

const Name = z.string().check(z.minLength(1));

export const HiddenNameSchema = z.object({ name: Name, species: Name });
export type HiddenName = z.infer<typeof HiddenNameSchema>;

export const NAME_REPORT_ANSWERS = ["done", "gone", "limit", "locked"] as const;
export type NameReportAnswer = (typeof NAME_REPORT_ANSWERS)[number];

export const NameReportReadSchema = z.object({
  reported: z.enum(NAME_REPORT_ANSWERS),
  species: z.nullable(Name),
});
export type NameReportRead = z.infer<typeof NameReportReadSchema>;

const RowNumberSchema = z.int().check(z.positive(), z.lte(Number.MAX_SAFE_INTEGER));

export const NameJudgeRequestSchema = z.union([
  z.strictObject({ garder: RowNumberSchema }),
  z.strictObject({ retirer: RowNumberSchema }),
  z.strictObject({}),
]);
export type NameJudgeRequest = z.infer<typeof NameJudgeRequestSchema>;

export const NAME_DECISIONS = ["done", "gone", "own", "kept", "withdrawn"] as const;
export type NameDecision = (typeof NAME_DECISIONS)[number];

export const ReportedNameSchema = z.object({
  id: RowNumberSchema,
  name: Name,
  species: z.nullable(z.string()),
  now: z.nullable(Name),
  former: z.array(Name),
  reports: z.int().check(z.gte(1)),
  since: z.int().check(z.gte(0)),
  own: z.boolean(),
});
export type ReportedName = z.infer<typeof ReportedNameSchema>;

export const ReportedNamesSchema = z.object({
  names: z.array(ReportedNameSchema),
  decided: z.catch(z.optional(z.enum(NAME_DECISIONS)), undefined),
});
export type ReportedNames = z.infer<typeof ReportedNamesSchema>;
