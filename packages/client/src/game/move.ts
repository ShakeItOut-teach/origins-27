/**
 * Ce que l'écran dit d'un petit déplacement (R-141, spécification partie 9) : l'heure
 * d'arrivée, le motif d'un refus, les eaux riches à dessiner. Aucune règle ici : le prix, la
 * durée et les refus viennent du moteur.
 */
import { ZONE_COUNT, migrateBlocked, migrateOffer, richWaters, richWeek } from "@o27/core";
import type { MigrateRefusal, MoveOffer, MoveRefusal, PlayerState, RichWater } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { formatCountdown, translate } from "./text";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

/** Ce que le joueur lit quand le moteur refuse un déplacement. */
const REFUSALS: Readonly<Record<MoveRefusal, TextKey>> = {
  moving: "state.moving",
  otherZone: "state.moveOtherZone",
  underAttack: "state.moveUnderAttack",
  busy: "state.migrateBusy",
  cellTaken: "state.moveCellTaken",
  insufficient: "state.missing",
};

/** Le texte d'un refus de déplacement ; `null` quand rien ne l'empêche. */
export function moveRefusalKey(code: MoveRefusal | null): TextKey | null {
  return code === null ? null : REFUSALS[code];
}

/**
 * L'heure d'arrivée, à l'heure de l'appareil : « 14:32 », ou « ven. 02:14 » quand on arrive
 * un autre jour. Les séparateurs sont ceux de la langue (`Intl`). `timeZone` ne sert qu'aux
 * tests.
 */
export function formatArrival(at: number, now: number, lang: Lang, timeZone?: string): string {
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const zone = timeZone === undefined ? {} : { timeZone };
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "short", ...zone });
  const sameDay = day.format(at) === day.format(now);
  return new Intl.DateTimeFormat(locale, {
    ...(sameDay ? {} : { weekday: "short" }),
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    ...zone,
  }).format(at);
}

/** La ligne du trajet : la distance, la durée et l'heure d'arrivée, en un seul texte. */
export function moveTripText(offer: MoveOffer, now: number, lang: Lang): string {
  const key = offer.distance === 1 ? "label.moveTripOne" : "label.moveTrip";
  return translate(lang, key)
    .replace("{n}", String(offer.distance))
    .replace("{d}", formatCountdown(offer.durationMs, lang))
    .replace("{t}", formatArrival(offer.arrivesAt, now, lang));
}

/** Ce que les eaux riches changent, avec les chiffres de l'équilibrage. */
export function richWatersText(lang: Lang): string {
  const { loadPercent, days } = BALANCE.ocean.richWaters;
  return translate(lang, "label.richWatersText")
    .replace("{n}", String(loadPercent - 100))
    .replace("{d}", String(days));
}

/** Les eaux riches de la semaine, dans toutes les zones d'eau : les mêmes pour tout le monde. */
export function weekRichWaters(state: PlayerState): readonly RichWater[] {
  const week = richWeek(state.seasonStart, state.now);
  const waters: RichWater[] = [];
  for (let zone = 0; zone < ZONE_COUNT; zone += 1) {
    waters.push(...richWaters(state.worldSeed, zone, week));
  }
  return waters;
}

/** Ce que le joueur lit quand le moteur refuse de remonter (la zone fermée a sa phrase). */
const MIGRATE_REFUSALS: Readonly<
  Record<Exclude<MigrateRefusal, "zoneClosed" | "surface">, TextKey>
> = {
  moving: "state.moving",
  busy: "state.migrateBusy",
  insufficient: "state.missing",
};

/**
 * Tout en haut des eaux. La sortie des eaux (la course à l'APEX) n'existe pas encore pour le
 * joueur avant son palier : la phrase renvoie alors au calendrier, pas à une rubrique fermée
 * (règle F-03).
 */
export function surfaceText(state: PlayerState, lang: Lang): string {
  return translate(lang, isVisible("apexRace", state.tier) ? "state.surface" : "state.surfaceSoon");
}

/** Pourquoi on ne peut pas remonter maintenant, dit au joueur ; `null` si on le peut. */
export function migrateRefusal(state: PlayerState, lang: Lang): string | null {
  const code = migrateBlocked(state);
  if (code === null) return null;
  if (code === "zoneClosed") {
    const day = migrateOffer(state, state.now)?.openDay ?? 0;
    return translate(lang, "state.zoneOpensDay").replace("{n}", String(day));
  }
  if (code === "surface") return surfaceText(state, lang);
  return translate(lang, MIGRATE_REFUSALS[code]);
}

/** Près d'un bord, une étiquette penche vers l'intérieur de la carte pour rester lisible. */
export function leaning(x: number): "west" | "east" | null {
  if (x > 0.7) return "west";
  return x < 0.3 ? "east" : null;
}

/**
 * Où l'on a touché un cadre, de 0 à 1 dans chaque sens. Au clavier (`detail` vaut 0), ou si le
 * cadre n'a pas de taille, c'est son centre.
 */
export function touchedAt(
  box: {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
  },
  touch: { readonly clientX: number; readonly clientY: number; readonly detail: number },
): { readonly x: number; readonly y: number } {
  if (touch.detail === 0 || box.width <= 0 || box.height <= 0) return { x: 0.5, y: 0.5 };
  return { x: (touch.clientX - box.left) / box.width, y: (touch.clientY - box.top) / box.height };
}
