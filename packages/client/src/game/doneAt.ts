/**
 * L'heure de fin d'un chantier, d'une évolution ou d'un lot de naissances (QV-01, ADR 0082) : le joueur
 * sait quand revenir. L'heure vient du navigateur, à l'heure de l'appareil : « 14:32 »,
 * « demain 07:40 », « ven. 07:40 ». Chaque écran la met dans sa propre phrase à trous
 * (`{d}` le temps qui reste, `{at}` l'heure de fin). `timeZone` ne sert qu'aux tests.
 */
import { formatDuration } from "./text";
import type { Lang } from "./text";

const DAY_MS = 86_400_000;

/** Le numéro du jour d'un instant, dans le fuseau donné (ou celui de l'appareil). */
function dayNumber(at: number, zone: { readonly timeZone?: string }): number {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...zone,
  }).formatToParts(at);
  const part = (type: string): number => Number(parts.find((one) => one.type === type)?.value);
  return Date.UTC(part("year"), part("month") - 1, part("day")) / DAY_MS;
}

/** L'heure de fin : seule le jour même, « demain » le lendemain, le jour de la semaine ensuite. */
export function doneAtText(at: number, now: number, lang: Lang, timeZone?: string): string {
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const zone = timeZone === undefined ? {} : { timeZone };
  const time = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    ...zone,
  }).format(at);
  const days = dayNumber(at, zone) - dayNumber(now, zone);
  if (days <= 0) return time;
  const day =
    days === 1
      ? new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(1, "day")
      : new Intl.DateTimeFormat(locale, { weekday: "short", ...zone }).format(at);
  return `${day} ${time}`;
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
