import { BALANCE } from "@o27/data";
import type { ContestPrizes, ContestTheme } from "@o27/data";

const RULES = BALANCE.contest;

type Earlier = (typeof RULES.earlier)[number];

export type ContestCalendar = typeof RULES.calendar;

function earlierSeason(seasonStart: number): Earlier | undefined {
  return RULES.earlier.find(({ before }) => seasonStart < before);
}

export function contestCalendar(seasonStart: number): ContestCalendar {
  return earlierSeason(seasonStart) ?? RULES.calendar;
}

export function nextContestNumber(seasonStart: number, day: number): number {
  return contestCalendar(seasonStart).openings.filter((opening) => opening <= day).length;
}

export function contestNumber(seasonStart: number, day: number): number {
  return day >= contestCalendar(seasonStart).restFrom
    ? -1
    : nextContestNumber(seasonStart, day) - 1;
}

export function contestTheme(seasonStart: number, contest: number): ContestTheme {
  return contestCalendar(seasonStart).themes[contest] ?? "power";
}

export function openingDay(seasonStart: number, contest: number): number {
  const { openings, restFrom } = contestCalendar(seasonStart);
  return openings[contest] ?? restFrom;
}

export function closingDay(seasonStart: number, contest: number): number {
  return openingDay(seasonStart, contest + 1);
}

export function specimensCountFrom(seasonStart: number, contest: number): number {
  const first = openingDay(seasonStart, contest);
  return contest >= contestCalendar(seasonStart).eveFrom ? first - 1 : first;
}

export function contestPrizes(seasonStart: number, contest: number): ContestPrizes {
  const former = earlierSeason(seasonStart)?.former;
  return former !== undefined && contest < former.until ? former.prizes : RULES.prizes;
}

export function lootCurve(seasonStart: number): Earlier["loot"] {
  return earlierSeason(seasonStart)?.loot ?? BALANCE.ranking.median.loot;
}

export const CONTESTS_MAX = Math.max(
  ...[RULES.calendar, ...RULES.earlier].map(({ openings }) => openings.length),
);
