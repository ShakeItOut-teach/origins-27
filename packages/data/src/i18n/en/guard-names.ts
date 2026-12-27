import type { frGuardNames } from "../fr/guard-names";

export const enGuardNames = {
  "names.empty": "No name to look at.",
  "names.reports.one": "Reported by 1 player",
  "names.reports.many": "Reported by {n} players",
  "names.since": "since {t}",
  "names.former": "Before: {names}",
  "names.now": "Now has “{name}”",
  "names.now.none": "No longer has a chosen name",
  "names.own": "This is your name: another guardian will decide.",
  "names.keep": "Keep",
  "names.keep.ask": "Keep “{name}”? It will stay, even if reported again.",
  "names.keep.confirm": "Keep it",
  "names.withdraw": "Withdraw",
  "names.withdraw.ask": "Withdraw “{name}” everywhere? Nobody will be able to take it again.",
  "names.withdraw.confirm": "Withdraw it",
  "names.back": "Cancel",
  "names.kept": "“{name}” had already been kept.",
  "names.withdrawn": "“{name}” had already been withdrawn.",
  "names.gone": "“{name}” is no longer waiting.",
  "names.failed": "No answer from the server. Try again.",
} as const satisfies Record<keyof typeof frGuardNames, string>;
