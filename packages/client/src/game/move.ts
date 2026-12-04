/**
 * Ce que l'écran dit d'un petit déplacement (R-141, spécification partie 9) : l'heure
 * d'arrivée, le motif d'un refus, les eaux riches à dessiner. Aucune règle ici : le prix, la
 * durée et les refus viennent du moteur.
 */
import { ZONE_COUNT, richWaters, richWeek } from "@o27/core";
import type { OrderErrorCode, PlayerState, RichWater } from "@o27/core";
import type { TextKey } from "@o27/data";
import type { Lang } from "./text";

/** Ce que le joueur lit quand le moteur refuse un déplacement. */
const REFUSALS: Partial<Record<OrderErrorCode, TextKey>> = {
  moving: "state.moving",
  otherZone: "state.moveOtherZone",
  underAttack: "state.moveUnderAttack",
  busy: "state.migrateBusy",
  cellTaken: "state.moveCellTaken",
  insufficient: "state.missing",
};

/** Le texte d'un refus de déplacement ; `null` quand rien ne l'empêche. */
export function moveRefusalKey(code: OrderErrorCode | null): TextKey | null {
  if (code === null) return null;
  return REFUSALS[code] ?? "state.moveCellTaken";
}

/**
 * L'heure d'arrivée, à l'heure de l'appareil : « 14:32 », ou « ven. 02:14 » quand on arrive
 * un autre jour. `timeZone` ne sert qu'aux tests.
 */
export function formatArrival(at: number, now: number, lang: Lang, timeZone?: string): string {
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const zone = timeZone === undefined ? {} : { timeZone };
  const clock = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", ...zone });
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "short", ...zone });
  if (day.format(at) === day.format(now)) return clock.format(at);
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", ...zone });
  return `${weekday.format(at)} ${clock.format(at)}`;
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
