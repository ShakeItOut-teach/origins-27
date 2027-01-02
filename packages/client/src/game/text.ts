/** Textes et mise en forme des nombres, dans la langue du joueur. */
import { MICRO } from "@o27/core";
import type { TextKey } from "@o27/data";
import { readText, writeText } from "./shelf";
import type { Shelf } from "./shelf";
import { spokenText } from "./spoken";
import type { Lang } from "./spoken";

export type { Lang } from "./spoken";

/** La locale d'une langue du jeu, pour les formateurs d'Intl. */
export function localeOf(lang: Lang): string {
  return lang === "fr" ? "fr-FR" : "en-GB";
}

/** Un texte à trous nommés : « {n}/{m} » devient « 2/10 ». */
export function fillText(text: string, holes: Readonly<Record<string, string | number>>): string {
  let out = text;
  for (const [name, value] of Object.entries(holes))
    out = out.replaceAll(`{${name}}`, String(value));
  return out;
}

export function detectLang(languages: readonly string[]): Lang {
  return languages[0]?.toLowerCase().startsWith("fr") === true ? "fr" : "en";
}

/** Vrais termes de la biologie (par défaut) ou mots simples : le joueur choisit. */
let science = true;
const TERMS_KEY = "o27.termes";

export function isScience(): boolean {
  return science;
}

export function setScience(value: boolean): void {
  science = value;
}

/** Le choix enregistré : `null` tant que le joueur n'a rien choisi. */
export function savedScience(storage: Pick<Storage, "getItem">): boolean | null {
  const value = storage.getItem(TERMS_KEY);
  return value === "science" ? true : value === "simples" ? false : null;
}

export function saveScience(storage: Pick<Storage, "setItem">, value: boolean): void {
  try {
    storage.setItem(TERMS_KEY, value ? "science" : "simples");
  } catch {
    return;
  }
}

export type WordSets<K extends string> = Readonly<
  Record<
    Lang,
    {
      readonly simple: Readonly<Record<K, string>>;
      readonly terms: Readonly<Partial<Record<K, string>>>;
    }
  >
>;

export function pickText<K extends string>(
  sets: WordSets<K>,
  lang: Lang,
  key: K,
  real: boolean,
): string {
  const { simple, terms } = sets[lang];
  return (real ? terms[key] : undefined) ?? simple[key];
}

/** Un texte dans la langue du joueur, avec le mot simple ou le vrai terme selon son réglage. */
export function translate(lang: Lang, key: TextKey, real: boolean = science): string {
  return spokenText(lang, key, real);
}

/** Une quantité de ressource, en unités entières. */
export function formatAmount(micro: number, lang: Lang): string {
  return Math.floor(micro / MICRO).toLocaleString(lang === "fr" ? "fr-FR" : "en-GB");
}

/**
 * Une quantité en bref, pour un plafond écrit à côté d'un compteur : entière jusqu'à 9 999,
 * puis en milliers (« 30k ») et en millions (« 1,2M »), arrondie vers le bas. Une décimale
 * seulement sous 100 : la barre du haut doit tenir sur une ligne de téléphone.
 */
export function formatShort(micro: number, lang: Lang): string {
  const whole = Math.floor(micro / MICRO);
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const cut = (value: number): string =>
    (value < 100 ? Math.floor(value * 10) / 10 : Math.floor(value)).toLocaleString(locale, {
      maximumFractionDigits: 1,
    });
  if (whole < 10_000) return whole.toLocaleString(locale);
  if (whole < 1_000_000)
    return fillText(translate(lang, "amount.thousands"), { n: cut(whole / 1000) });
  return fillText(translate(lang, "amount.millions"), { n: cut(whole / 1_000_000) });
}

export const formatShortCount = (value: number, lang: Lang): string =>
  formatShort(Math.round(value) * MICRO, lang);

/** Une quantité signée : « +12 » gagné, « −3 » perdu ; moins d'une unité, « 0 », sans signe. */
export function formatSigned(micro: number, lang: Lang): string {
  const whole = formatAmount(Math.abs(micro), lang);
  if (Math.abs(micro) < MICRO) return whole;
  return fillText(translate(lang, micro > 0 ? "amount.plus" : "amount.minus"), { n: whole });
}

/** Les formes d'un rang, selon la règle des ordinaux de la langue (Intl.PluralRules). */
const ORDINALS: Readonly<Record<string, TextKey>> = {
  one: "ordinal.one",
  two: "ordinal.two",
  few: "ordinal.few",
  other: "ordinal.other",
};

/**
 * Un rang d'arrivée, écrit à la façon de la langue : « 1ʳᵉ », « 2ᵉ », « 31ᵉ » (au féminin : la
 * place, la lignée) ; « 1st », « 2nd », « 3rd », « 11th », « 21st ».
 */
export function formatOrdinal(place: number, lang: Lang): string {
  const rule = new Intl.PluralRules(lang === "fr" ? "fr-FR" : "en-GB", { type: "ordinal" });
  const key = ORDINALS[rule.select(place)] ?? "ordinal.other";
  return fillText(translate(lang, key), { n: String(place) });
}

/** La forme d'un nom ou d'un verbe pour ce nombre, selon la règle de pluriel de la langue. */
export function pluralForm(n: number, lang: Lang): "one" | "other" {
  const rule = new Intl.PluralRules(localeOf(lang));
  return rule.select(n) === "one" ? "one" : "other";
}

/** Un niveau sur le plus haut : « 3/20 », le signe pris aux textes (F-07). */
export function levelOutOf(lang: Lang, level: number, max: number): string {
  return fillText(translate(lang, "tree.level"), { n: level, m: max });
}

export function countOf(lang: Lang, n: number, max: number): string {
  return fillText(translate(lang, "count.outOf"), {
    n: formatCount(n, lang),
    max: formatCount(max, lang),
  });
}

/** Un nombre entier (une force, un nombre de cellules), écrit à la façon de la langue. */
export function formatCount(value: number, lang: Lang): string {
  return Math.round(value).toLocaleString(lang === "fr" ? "fr-FR" : "en-GB");
}

/**
 * Une quantité gagnée par minute, en millionièmes d'unité : entière dès 10, avec une décimale
 * en dessous. Un petit chiffre qui bouge se voit mieux à la minute qu'à la seconde.
 */
export function formatPerMinute(microPerMinute: number, lang: Lang): string {
  return formatSmall(microPerMinute, lang);
}

/** Une quantité consommée par heure, en millionièmes d'unité : entière dès 10, une décimale en dessous. */
export function formatPerHour(microPerHour: number, lang: Lang): string {
  return formatSmall(microPerHour, lang);
}

function formatSmall(micro: number, lang: Lang): string {
  const units = micro / MICRO;
  const digits = units >= 10 ? 0 : 1;
  return units.toLocaleString(lang === "fr" ? "fr-FR" : "en-GB", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

const oneDecimal = (lang: Lang): Intl.NumberFormat =>
  new Intl.NumberFormat(localeOf(lang), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const TENTHS: Readonly<Record<Lang, Intl.NumberFormat>> = {
  fr: oneDecimal("fr"),
  en: oneDecimal("en"),
};

export function formatTenths(hundredths: number, lang: Lang): string {
  return TENTHS[lang].format(Math.trunc(Math.abs(hundredths) / 10) / 10);
}

/** Une profondeur en mètres, avec l'espace des milliers de la langue. */
export function formatDepth(metres: number, lang: Lang): string {
  return new Intl.NumberFormat(lang === "fr" ? "fr-FR" : "en-US").format(metres);
}

/**
 * Une durée de minuteur : « 45 s », « 1 min 30 », puis « 20 h 12 » dès une heure
 * (minutes arrondies au-dessus, comme le compte à rebours).
 */
export function formatDuration(ms: number, lang: Lang): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  if (seconds < 60) return `${String(seconds)} ${translate(lang, "unit.seconds")}`;
  if (seconds >= 3600)
    return formatHours(Math.ceil(seconds / 60) / 60, translate(lang, "unit.hours"), " ");
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest === 0
    ? `${String(minutes)} ${translate(lang, "unit.minutes")}`
    : `${String(minutes)} ${translate(lang, "unit.minutes")} ${String(rest).padStart(2, "0")}`;
}

/**
 * Le minuteur d'un chantier posé sur la lame : une seule unité, arrondie au-dessus, pour tenir sous
 * son organite sans toucher le voisin (« 45 s », « 12 min », « 5 h », « 3 j »). Le temps exact est
 * dans la fiche de l'organite.
 */
export function formatTimer(ms: number, lang: Lang): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  if (seconds < 60) return `${String(seconds)} ${translate(lang, "unit.seconds")}`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${String(minutes)} ${translate(lang, "unit.minutes")}`;
  const hours = Math.ceil(minutes / 60);
  if (hours < 48) return `${String(hours)} ${translate(lang, "unit.hours")}`;
  return `${String(Math.ceil(hours / 24))} ${translate(lang, "unit.days")}`;
}

/** Une longue durée, arrondie : « 12 min », « 8 h », « 3 j ». */
export function formatAway(ms: number, lang: Lang): string {
  const minutes = Math.max(1, Math.floor(ms / 60_000));
  if (minutes < 60) return `${String(minutes)} ${translate(lang, "unit.minutes")}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${String(hours)} ${translate(lang, "unit.hours")}`;
  return `${String(Math.floor(hours / 24))} ${translate(lang, "unit.days")}`;
}

/** Un nombre d'heures de l'équilibrage écrit en durée : « 7 h 30 », « 8 h ». */
export function formatHours(hours: number, unit: string, space = "\u00A0"): string {
  const minutes = Math.round(hours * 60);
  const whole = `${String(Math.floor(minutes / 60))}${space}${unit}`;
  return minutes % 60 === 0 ? whole : `${whole}${space}${String(minutes % 60).padStart(2, "0")}`;
}

/** Un compte à rebours : « 3 j 4 h », « 5 h 12 », « 8 min ». */
export function formatCountdown(ms: number, lang: Lang): string {
  const minutes = Math.max(0, Math.ceil(ms / 60_000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) {
    return `${String(days)} ${translate(lang, "unit.days")} ${String(hours)} ${translate(lang, "unit.hours")}`;
  }
  if (hours > 0) {
    return `${String(hours)} ${translate(lang, "unit.hours")} ${String(minutes % 60).padStart(2, "0")}`;
  }
  return `${String(Math.max(1, minutes))} ${translate(lang, "unit.minutes")}`;
}

const LANG_KEY = "o27.langue";

/** La langue choisie par le joueur si elle existe, sinon celle de l'appareil. */
export function initialLang(
  storage: Pick<Storage, "getItem"> | null,
  languages: readonly string[],
): Lang {
  const saved = readText(storage, LANG_KEY);
  return saved === "fr" || saved === "en" ? saved : detectLang(languages);
}

export function saveLang(shelf: Shelf | null, lang: Lang): void {
  writeText(shelf, LANG_KEY, lang);
}
