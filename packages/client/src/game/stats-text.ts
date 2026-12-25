/**
 * Les textes du panneau des statistiques du gardien : chaque signe qui porte un sens (« – » pour
 * « pas de valeur », le « % », la note, les séparateurs) vient de `@o27/data` (règle F-07, charte G-03).
 */
import type { GameStats } from "./community";
import { guardScreenText } from "./guardText";
import { fillText, formatDuration } from "./text";
import type { Lang } from "./text";

type FeedbackEntry = GameStats["feedback"]["latest"][number];

/** Une valeur déjà mise en forme, ou le signe « pas de valeur ». */
export function valueOrNone(value: string | null, lang: Lang): string {
  return value ?? guardScreenText(lang, "stats.noValue");
}

/** Le temps joué un jour, ou « rien » s'il est nul. */
export function playedText(seconds: number, lang: Lang): string {
  return valueOrNone(seconds > 0 ? formatDuration(seconds * 1000, lang) : null, lang);
}

/** Une part en pour cent, ou « pas de valeur » quand il n'y a rien à diviser. */
export function percentText(part: number, whole: number, lang: Lang): string {
  if (whole <= 0) return valueOrNone(null, lang);
  return fillText(guardScreenText(lang, "stats.percent"), { n: Math.round((part * 100) / whole) });
}

/** Une ligne d'avis : « 4 sur 5 · Jour 3 · palier 2 · en ». */
export function feedbackRowText(entry: FeedbackEntry, lang: Lang): string {
  let row = fillText(guardScreenText(lang, "stats.feedback.row"), {
    d: entry.seasonDay,
    t: entry.tier,
  });
  if (entry.rating !== null) {
    const r = fillText(guardScreenText(lang, "feedback.star"), { n: entry.rating });
    row = fillText(guardScreenText(lang, "stats.feedback.rated"), { r, row });
  }
  if (entry.lang !== "") {
    row = fillText(guardScreenText(lang, "stats.feedback.withLang"), { row, lang: entry.lang });
  }
  return row;
}
