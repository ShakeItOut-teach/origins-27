/**
 * Ce que l'écran dit d'un petit déplacement (R-141, spécification partie 9) : l'heure
 * d'arrivée, le motif d'un refus, les eaux riches à dessiner. Aucune règle ici : le prix, la
 * durée et les refus viennent du moteur.
 */
import {
  ZONE_COUNT,
  descentBlocked,
  harvestLeavesAgain,
  migrateBlocked,
  migrateOffer,
  richWaters,
  richWeek,
} from "@o27/core";
import type {
  DescentRefusal,
  MigrateRefusal,
  MoveOffer,
  MoveRefusal,
  PlayerState,
  RichWater,
} from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { keptOne } from "./recheck";
import { sortieReading } from "./sortieText";
import { formatCountdown, translate, fillText } from "./text";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

/** Ce que le joueur lit quand le moteur refuse un déplacement. */
const REFUSALS: Readonly<Record<Exclude<MoveRefusal, "busy">, TextKey>> = {
  moving: "state.moving",
  otherZone: "state.moveOtherZone",
  underAttack: "state.moveUnderAttack",
  cellTaken: "state.moveCellTaken",
  insufficient: "state.missing",
};

const againKept = keptOne<boolean>();

function busyKey(state: PlayerState): TextKey {
  const again = againKept(state.now, sortieReading(state, ""), () => harvestLeavesAgain(state));
  if (again) return "state.busyAuto";
  return state.sorties.length > 0 ? "state.migrateBusy" : "state.busyHelping";
}

export function moveRefusalKey(code: MoveRefusal | null, state: PlayerState): TextKey | null {
  if (code === "busy") return busyKey(state);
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
  return fillText(translate(lang, key), {
    n: String(offer.distance),
    d: formatCountdown(offer.durationMs, lang),
    t: formatArrival(offer.arrivesAt, now, lang),
  });
}

/** Ce que les eaux riches changent, avec les chiffres de l'équilibrage. */
export function richWatersText(lang: Lang): string {
  const { loadPercent, days } = BALANCE.ocean.richWaters;
  return fillText(translate(lang, "label.richWatersText"), {
    n: String(loadPercent - 100),
    d: String(days),
  });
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
  Record<Exclude<MigrateRefusal, "zoneClosed" | "surface" | "busy">, TextKey>
> = {
  moving: "state.moving",
  underAttack: "state.moveUnderAttack",
  insufficient: "state.missing",
};

const DESCENT_REFUSALS: Readonly<Record<Exclude<DescentRefusal, "busy" | "deepest">, TextKey>> = {
  moving: "state.moving",
  leavingWater: "state.descendLeaving",
  underAttack: "state.moveUnderAttack",
};

export interface DescentRefused {
  readonly code: string | null;
  readonly at: number;
}

export function attackStands(state: PlayerState, refused: DescentRefused | undefined): boolean {
  if (refused?.code !== "underAttack") return false;
  return !state.reports.some(({ kind, at }) => kind === "defense" && at > refused.at);
}

export function descentLost(state: PlayerState, refused: DescentRefused | undefined): boolean {
  return refused !== undefined && !attackStands(state, refused);
}

export function descentRefusalKey(state: PlayerState, isAttacked: boolean): TextKey | null {
  const code = descentBlocked(state, isAttacked);
  if (code === null || code === "deepest") return null;
  return code === "busy" ? busyKey(state) : DESCENT_REFUSALS[code];
}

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
    return fillText(translate(lang, "state.zoneOpensDay"), { n: String(day) });
  }
  if (code === "surface") return surfaceText(state, lang);
  if (code === "busy") return translate(lang, busyKey(state));
  return translate(lang, MIGRATE_REFUSALS[code]);
}
