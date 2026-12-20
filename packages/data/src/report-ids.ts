/**
 * Les sortes de rapports du journal, et les raisons d'un demi-tour. `ids.ts` les reprend avec les
 * autres listes.
 */
export const REPORT_KINDS = [
  "raid",
  "defense",
  "hunt",
  "harvest",
  "leviathan",
  "famine",
  "escort",
  "turnback",
  "spy",
] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

/**
 * Pourquoi le rival annoncé a fait demi-tour sans combat (ADR 0105) : devenu allié, remplacé par
 * un vrai joueur, la cellule plus parmi ses voisins, ou protégée par sa nuit.
 */
export const TURNBACK_REASONS = ["ally", "human", "away", "night"] as const;
export type TurnbackReason = (typeof TURNBACK_REASONS)[number];
