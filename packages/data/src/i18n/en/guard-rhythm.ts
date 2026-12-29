import type { frGuardRhythm } from "../fr/guard-rhythm";

export const enGuardRhythm = {
  "rhythm.title": "Player rhythm",
  "rhythm.text":
    "Accounts sorted into ranges, with no names. Nothing here accuses anyone: we measure first.",
  "rhythm.wait": "Loading…",
  "rhythm.expected": "Measuring has begun. First figures from {a}.",
  "rhythm.empty.days": "Nobody played from {a} to {b}.",
  "rhythm.empty.day": "Nobody played on {a}.",
  "rhythm.days.one": "1 account played from {a} to {b}.",
  "rhythm.days.many": "{n} accounts played from {a} to {b}.",
  "rhythm.day.one": "1 account played on {a}.",
  "rhythm.day.many": "{n} accounts played on {a}.",
  "rhythm.pauses": "Longest break from playing",
  "rhythm.pauses.text": "A night’s sleep shows up here.",
  "rhythm.pauses.away": "At least one day without playing",
  "rhythm.equal": "Returns spaced by the same time",
  "rhythm.equal.text":
    "The share of returns separated by almost the same wait. A timer gets close to 100%.",
  "rhythm.equal.few": "Too few returns to tell",
  "rhythm.played": "Hours played per day, on average",
  "rhythm.played.text": "Ten minutes count as soon as one action is made in them.",
  "rhythm.hours.below": "Under {b}\u00A0h",
  "rhythm.hours.between": "{a}\u00A0h to {b}\u00A0h",
  "rhythm.hours.above": "{a}\u00A0h or more",
  "rhythm.share.below": "Under {b}%",
  "rhythm.share.between": "{a}% to {b}%",
  "rhythm.share.above": "{a}% or more",
} as const satisfies Record<keyof typeof frGuardRhythm, string>;
