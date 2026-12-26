/**
 * L'heure de fin d'un chantier, d'une évolution ou d'un lot de naissances (QV-01, ADR 0082) : le joueur
 * sait quand revenir. L'heure vient du navigateur, à l'heure de l'appareil : « 14:32 »,
 * « demain 07:40 », « ven. 07:40 ». Chaque écran la met dans sa propre phrase à trous
 * (`{d}` le temps qui reste, `{at}` l'heure de fin). `timeZone` ne sert qu'aux tests.
 */
import { formatDuration } from "./text";
import type { Lang } from "./text";

const DAY_MS = 86_400_000;

interface Zone {
  readonly timeZone?: string;
}

const CLOCKS = {
  time: { hour: "2-digit", minute: "2-digit", hourCycle: "h23" },
  date: { year: "numeric", month: "2-digit", day: "2-digit" },
  weekday: { weekday: "short" },
} as const satisfies Readonly<Record<string, Intl.DateTimeFormatOptions>>;

const clocks = new Map<string, Intl.DateTimeFormat>();
const tomorrows = new Map<string, string>();

function clock(kind: keyof typeof CLOCKS, locale: string, zone: Zone): Intl.DateTimeFormat {
  const key = [kind, locale, zone.timeZone].join();
  const kept = clocks.get(key) ?? new Intl.DateTimeFormat(locale, { ...CLOCKS[kind], ...zone });
  clocks.set(key, kept);
  return kept;
}

function tomorrow(locale: string): string {
  const kept =
    tomorrows.get(locale) ??
    new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(1, "day");
  tomorrows.set(locale, kept);
  return kept;
}

/** Le numéro du jour d'un instant, dans le fuseau donné (ou celui de l'appareil). */
function dayNumber(at: number, zone: Zone): number {
  const parts = clock("date", "en-CA", zone).formatToParts(at);
  const part = (type: string): number => Number(parts.find((one) => one.type === type)?.value);
  return Date.UTC(part("year"), part("month") - 1, part("day")) / DAY_MS;
}

/** L'heure de fin : seule le jour même, « demain » le lendemain, le jour de la semaine ensuite. */
export function doneAtText(at: number, now: number, lang: Lang, timeZone?: string): string {
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const zone = timeZone === undefined ? {} : { timeZone };
  const time = clock("time", locale, zone).format(at);
  const days = dayNumber(at, zone) - dayNumber(now, zone);
  if (days <= 0) return time;
  const day = days === 1 ? tomorrow(locale) : clock("weekday", locale, zone).format(at);
  return `${day}\u00A0${time}`;
}

/** Les trous d'une phrase de fin : `{d}` le temps qui reste, `{at}` l'heure de fin. */
export function leftHoles(
  at: number,
  now: number,
  lang: Lang,
  timeZone?: string,
): { readonly d: string; readonly at: string } {
  return { d: formatDuration(at - now, lang), at: doneAtText(at, now, lang, timeZone) };
}
