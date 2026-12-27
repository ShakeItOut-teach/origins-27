import { z } from "zod/mini";

const Days = z.int().check(z.gte(1), z.lte(400));

export const PlayerNameRulesSchema = z.strictObject({
  minLength: z.int().check(z.gte(1), z.lte(10)),
  maxLength: z.int().check(z.gte(4), z.lte(40)),
  minLetters: z.int().check(z.gte(1), z.lte(10)),
  changeDays: Days,
  keepDays: Days,
  formerShown: z.int().check(z.gte(1), z.lte(10)),
  formerDays: Days,
  visitorDays: Days,
  purgeBatch: z.int().check(z.gte(1), z.lte(1000)),
});
export type PlayerNameRules = z.infer<typeof PlayerNameRulesSchema>;

export const PLAYER_NAME: PlayerNameRules = PlayerNameRulesSchema.parse({
  minLength: 3,
  maxLength: 16,
  minLetters: 2,
  changeDays: 7,
  keepDays: 14,
  formerShown: 2,
  formerDays: 30,
  visitorDays: 60,
  purgeBatch: 200,
});

export const RESERVED_NAMES = {
  inside: [
    "origins",
    "gardien",
    "guardian",
    "admin",
    "moderateur",
    "moderatrice",
    "moderator",
    "moderation",
    "support",
  ],
  whole: ["modo", "staff"],
  harmless: ["badminton", "supporter", "supportrice"],
  robot: "specimen",
} as const;

export const PLAYER_NAME_REQUEST_MAX = 100;

export const PLAYER_NAME_GESTURES = {
  first: "nameFirst",
  changed: "nameChanged",
  shape: "nameShape",
  reserved: "nameReserved",
  latin: "nameLatin",
  insult: "nameInsult",
  taken: "nameTaken",
  tooSoon: "nameTooSoon",
  sanctioned: "nameSanctioned",
  banned: "nameWithdrawnAsked",
  reported: "nameReported",
  kept: "nameKept",
  withdrawn: "nameWithdrawn",
} as const;
export type PlayerNameGesture = (typeof PLAYER_NAME_GESTURES)[keyof typeof PLAYER_NAME_GESTURES];
