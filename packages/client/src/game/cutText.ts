/**
 * Les mots de la coupe (ADR 0143) : un facteur (« ×1,4 »), la ligne d'une cible sous sa gravure,
 * le minuteur d'une sortie. Les textes viennent de `@o27/data`.
 */
import type { TextKey } from "@o27/data";
import type { CutTarget } from "./cutTargets";
import type { CutTrip } from "./cutTrips";
import type { Guard, Shortfall, Verdict } from "./targetForecast";
import { formatCount, formatDuration, translate } from "./text";
import type { Lang } from "./text";

/** Un pourcentage écrit en facteur, dans la langue du joueur : 140 → « 1,4 ». */
export function formatFactor(percent: number, lang: Lang): string {
  return (percent / 100).toLocaleString(lang === "fr" ? "fr-FR" : "en-GB", {
    maximumFractionDigits: 2,
  });
}

/** Le minuteur d'une sortie : « arrivée 4 min », « au combat », « retour 3 min ». */
export function tripText(trip: CutTrip, lang: Lang): string {
  const key: TextKey =
    trip.phase === "out"
      ? "cut.trip.out"
      : trip.phase === "fight"
        ? "cut.trip.fight"
        : "cut.trip.back";
  return translate(lang, key).replace("{t}", formatDuration(trip.leftMs, lang));
}

/** Sous la gravure : la sortie en cours vers elle, son repos, ou son trajet. */
export function targetLine(target: CutTarget, trip: CutTrip | undefined, lang: Lang): string {
  if (trip !== undefined) return tripText(trip, lang);
  if (target.restingMs > 0) {
    return translate(lang, "cut.resting").replace("{t}", formatDuration(target.restingMs, lang));
  }
  return formatDuration(target.durationMs, lang);
}

/** Ce que dit la cible à voix haute : son nom, puis qui elle est. */
export function targetVoice(name: string, target: CutTarget, lang: Lang): string {
  return translate(lang, "cut.target")
    .replace("{n}", name)
    .replace("{s}", translate(lang, `cut.side.${target.side}`));
}

const FORECAST_TITLES: Readonly<Record<Verdict | "empty", TextKey>> = {
  win: "cut.fore.win",
  lose: "cut.fore.lose",
  maybe: "cut.fore.maybe",
  unknown: "cut.fore.unknown",
  empty: "cut.fore.empty",
};

const FORECAST_TEXTS: Readonly<Record<Exclude<Verdict, "win"> | "empty", TextKey>> = {
  lose: "cut.fore.loseText",
  maybe: "cut.fore.maybeText",
  unknown: "cut.fore.unknownText",
  empty: "cut.fore.emptyText",
};

/** Le verdict de la prévision, en titre puis en phrase ; une victoire dit sa marge. */
export function forecastWords(
  verdict: Verdict | "empty",
  margin: number,
  lang: Lang,
): { readonly title: string; readonly text: string } {
  const title = translate(lang, FORECAST_TITLES[verdict]);
  const text =
    verdict === "win"
      ? translate(lang, "cut.fore.winText").replace("{n}", formatCount(margin, lang))
      : translate(lang, FORECAST_TEXTS[verdict]);
  return { title, text };
}

/** Ce qui manque : « Il vous manque 6 d'attaque, soit +2 Chasseuse. », ou l'armée ne suffit pas. */
export function missingText(missing: Shortfall, lang: Lang): string {
  if (missing.add === null) return translate(lang, "cut.fore.short");
  return translate(lang, "cut.fore.missing")
    .replace("{n}", formatCount(missing.need, lang))
    .replace("{k}", String(missing.add.count))
    .replace("{troop}", translate(lang, `troop.${missing.add.troop}.name`));
}

/** La garde dans la barre : exacte, ou sa fourchette « 120–160 ». */
export function guardText(guard: Guard, lang: Lang): string {
  if (guard.known === "range") {
    return `${formatCount(guard.low, lang)}–${formatCount(guard.high, lang)}`;
  }
  return guard.known === "exact" ? formatCount(guard.value, lang) : "";
}
