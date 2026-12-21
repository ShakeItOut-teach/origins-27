/**
 * Les mots de la coupe (ADR 0143) : un facteur (« ×1,4 »), la ligne d'une cible sous sa gravure,
 * le minuteur d'une sortie, le verdict d'une prévision. À l'écran, une icône et un chiffre ; la
 * phrase n'est dite qu'à voix haute. Les textes viennent de `@o27/data`.
 */
import { TROOP_IDS } from "@o27/data";
import type { TextKey, TroopId } from "@o27/data";
import { SIDE_ICON } from "./cutIcons";
import type { CutIcon } from "./cutIcons";
import type { CutTarget } from "./cutTargets";
import type { CutTrip } from "./cutTrips";
import type { Guard, Shortfall, Verdict } from "./targetForecast";
import { signed as signedFact } from "./facts";
import { fillText, formatCount, formatDuration, pluralForm, translate } from "./text";
import type { Lang } from "./text";

/** Un pourcentage écrit en facteur, dans la langue du joueur : 140 → « 1,4 ». */
export function formatFactor(percent: number, lang: Lang): string {
  return (percent / 100).toLocaleString(lang === "fr" ? "fr-FR" : "en-GB", {
    maximumFractionDigits: 2,
  });
}

/**
 * Une ligne en icône et chiffre (règle du propriétaire du 20/12/2026 : « des icônes à la place
 * des mots ») : l'icône au trait, le chiffre à l'écran, et la phrase dite à voix haute seulement.
 */
export interface IconLine {
  readonly icon: TripIcon | null;
  readonly text: string;
  readonly voice: string;
}

/** Les icônes du minuteur d'une sortie : chacune nommée par le « ? » de la carte (`ICON_NAMES`). */
export type TripIcon = Extract<CutIcon, "approach" | "clash" | "homeward" | "rest">;

const TRIP_ICONS: Readonly<Record<CutTrip["phase"], TripIcon>> = {
  out: "approach",
  fight: "clash",
  back: "homeward",
};

const TRIP_VOICES: Readonly<Record<CutTrip["phase"], TextKey>> = {
  out: "cut.trip.out",
  fight: "cut.trip.fight",
  back: "cut.trip.back",
};

/** Le minuteur d'une sortie : l'aller, le combat ou le retour, et le temps qui reste. */
export function tripLine(trip: CutTrip, lang: Lang): IconLine {
  const time = trip.phase === "fight" ? "" : formatDuration(trip.leftMs, lang);
  return {
    icon: TRIP_ICONS[trip.phase],
    text: time,
    voice: translate(lang, TRIP_VOICES[trip.phase]).replace("{t}", time),
  };
}

/** Sous la gravure : la sortie en cours vers elle, son repos, ou son trajet. */
export function targetLine(target: CutTarget, trip: CutTrip | undefined, lang: Lang): IconLine {
  if (trip !== undefined) return tripLine(trip, lang);
  if (target.restingMs > 0) {
    const time = formatDuration(target.restingMs, lang);
    return {
      icon: "rest",
      text: time,
      voice: translate(lang, "cut.resting").replace("{t}", time),
    };
  }
  const time = formatDuration(target.durationMs, lang);
  return { icon: null, text: time, voice: time };
}

/** Où en est une sortie, et dans combien de temps elle rentre : « En route · 3 min ». */
export function statusTime(lang: Lang, status: TextKey, leftMs: number): string {
  return translate(lang, "cut.statusTime")
    .replace("{s}", translate(lang, status))
    .replace("{t}", formatDuration(leftMs, lang));
}

/** Une sortie au combat, partie (sans réponse encore) ou sur le retour, et son temps. */
export function fightStatus(lang: Lang, face: boolean, away: boolean, leftMs: number): string {
  return statusTime(
    lang,
    face ? "state.fighting" : away ? "state.away" : "state.returning",
    leftMs,
  );
}

/** Les cellules vues en espionnant : « 12 Phagocyte · 3 Macrophage », les sortes absentes tues. */
export function troopList(lang: Lang, troops: Readonly<Record<TroopId, number>>): string {
  return TROOP_IDS.filter((id) => troops[id] > 0)
    .map((id) =>
      fillText(translate(lang, "cut.troopCount"), {
        n: formatCount(troops[id], lang),
        t: translate(lang, `troop.${id}.name`),
      }),
    )
    .join(translate(lang, "cut.listSep"));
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

/** L'icône du verdict ; un groupe vide n'en a pas. */
export const FORECAST_ICONS = {
  win: "won",
  lose: "beaten",
  maybe: "maybe",
  unknown: "spy",
  empty: null,
} as const;

/** L'icône de ce que donnerait toute l'armée, dans le tableau ; le mot est dit à voix haute. */
export const TABLE_ICONS = {
  win: "won",
  lose: "beaten",
  maybe: "maybe",
  unknown: "spy",
  harvest: "harvest",
  ally: "ally",
  resting: "rest",
} as const;

/** L'icône du camp d'une cible, qui double sa couleur (G-57) : celle que nomme le « ? ». */
export const SIDE_ICONS = SIDE_ICON;

/**
 * Une marge signée : « +12 », « −3 », « 0 ». Provisoire : un renvoi vers `signed` de facts.ts,
 * gardé tant que la fiche de prévision (ui/TargetForecast.tsx) l'appelle.
 */
export function signed(value: number, lang: Lang): string {
  return signedFact(lang, value);
}

/** Le verdict à voix haute : son nom, et sa marge quand elle se connaît. */
export function forecastVoice(
  verdict: Verdict | "empty",
  margin: number | null,
  lang: Lang,
): string {
  const title = translate(lang, FORECAST_TITLES[verdict]);
  if (margin === null || verdict === "empty") return title;
  return translate(lang, "cut.fore.voice")
    .replace("{v}", title)
    .replace("{m}", signedFact(lang, margin));
}

/** La bulle à voix haute : « Si vous attrapez la bulle : +25 % · Gagné ». */
export function bubbleVoice(gain: string, verdict: Verdict, lang: Lang): string {
  return translate(lang, "cut.fore.bubble")
    .replace("{p}", gain)
    .replace("{v}", translate(lang, FORECAST_TITLES[verdict]));
}

/**
 * Ce qui manque : « Il vous manque 6 d'attaque, soit 2 cellules « Chasseuse » de plus. », ou
 * toutes les cellules filles ne suffisent pas. La phrase suit le nombre (G-35).
 */
export function missingText(missing: Shortfall, lang: Lang): string {
  if (missing.add === null) return translate(lang, "cut.fore.short");
  return translate(lang, `cut.fore.missing.${pluralForm(missing.add.count, lang)}`)
    .replace("{n}", formatCount(missing.need, lang))
    .replace("{k}", String(missing.add.count))
    .replace("{troop}", translate(lang, `troop.${missing.add.troop}.name`));
}

/** La garde dans la barre : exacte, ou sa fourchette « 120–160 ». */
export function guardText(guard: Guard, lang: Lang): string {
  if (guard.known === "range") {
    return translate(lang, "label.guardSpan")
      .replace("{a}", formatCount(guard.low, lang))
      .replace("{b}", formatCount(guard.high, lang));
  }
  return guard.known === "exact" ? formatCount(guard.value, lang) : "";
}
