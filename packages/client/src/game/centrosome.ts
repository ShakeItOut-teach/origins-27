/**
 * Le Centrosome (ADR 0096, ADR 0131) : ce qu'il montre, tiré du moteur. Ce que mangent les
 * cellules filles par heure, les lots qui naissent avec le temps qui reste et l'heure de fin, ce
 * que vaut une cellule fille. Aucune règle ici : les durées, l'entretien et les forces viennent de `core`.
 */
import { birthSchedule, birthUpkeep, birthsMs, troopDefense, upkeepRate } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, STRONG_AGAINST } from "@o27/data";
import type { Order, PreyKind, TroopId } from "@o27/data";
import { leftHoles } from "./doneAt";
import { noteGesture } from "./gestures";
import type { Lang } from "./text";
import { fillText, formatCount, formatCountdown, formatDuration, translate } from "./text";

const HOUR_MS = 3_600_000;

export interface TroopSheet {
  readonly attack: number;
  readonly defense: number;
  /** La sorte de proie qu'elle frappe deux fois plus fort ; `null` : aucune. */
  readonly strong: PreyKind | null;
}

export function troopSheet(troop: TroopId): TroopSheet {
  const data = BALANCE.troops[troop];
  return {
    attack: data.power,
    defense: troopDefense(troop),
    strong: STRONG_AGAINST[troop],
  };
}

/** Ce que mangent toutes les cellules filles vivantes, en millionièmes de sucre par heure. */
export function upkeepPerHour(state: PlayerState): number {
  return upkeepRate(state) * HOUR_MS;
}

/** Les cellules filles qui vont naître : le lot en cours et la file. */
export function birthsWaiting(state: PlayerState): number {
  return birthSchedule(state).reduce((sum, batch) => sum + batch.count, 0);
}

/** Un temps qui reste : « 45 s », « 12 min 30 » sous l'heure, « 5 h 12 », « 2 j 3 h » au-delà. */
function leftText(ms: number, lang: Lang): string {
  return ms < HOUR_MS ? formatDuration(ms, lang) : formatCountdown(ms, lang);
}

export function birthTime(state: PlayerState, troop: TroopId, count: number, lang: Lang): string {
  return leftText(birthsMs(state, troop, count), lang);
}

export interface Growth {
  readonly count: number;
  readonly d: string;
  readonly at: string;
}

export function growthOf(state: PlayerState, troop: TroopId, lang: Lang): Growth | null {
  const lots = birthLines(state, lang).filter((line) => line.troop === troop);
  const last = lots.at(-1);
  if (last === undefined) return null;
  return { count: lots.reduce((sum, lot) => sum + lot.count, 0), ...last.holes };
}

/** Une ligne de la file : le lot, le temps qui reste avant sa dernière naissance, et l'heure. */
export interface BirthLine {
  readonly troop: TroopId;
  readonly count: number;
  /** Le premier lot, celui qui naît en ce moment. */
  readonly running: boolean;
  readonly holes: { readonly d: string; readonly at: string };
}

/** Les lots, celui qui naît d'abord ; vide si rien ne naît. `timeZone` ne sert qu'aux tests. */
export function birthLines(state: PlayerState, lang: Lang, timeZone?: string): BirthLine[] {
  return birthSchedule(state).map((batch, index) => {
    const holes = leftHoles(batch.endsAt, state.now, lang, timeZone);
    return {
      troop: batch.troop,
      count: batch.count,
      running: index === 0,
      holes: { ...holes, d: leftText(batch.endsAt - state.now, lang) },
    };
  });
}

/**
 * Contre quelle proie une cellule fille frappe plus fort, en mots : « ×2 contre les amibes ». Le
 * multiplicateur vient de l'équilibrage (`BALANCE.hunt.strongMultiplier`, règle B-24).
 */
export function strongLabel(kind: PreyKind, lang: Lang): string {
  return fillText(translate(lang, `centro.strong.${kind}`), {
    n: formatCount(BALANCE.hunt.strongMultiplier, lang),
  });
}

/** Envoie l'ordre de faire naître ; derrière une naissance en cours, le geste est compté (C-17). */
export function sendBirths(
  state: PlayerState,
  troop: TroopId,
  count: number,
  onOrder: (order: Order) => void,
): void {
  if (state.training !== null) noteGesture("birthQueued");
  if (birthUpkeep(state, troop, count).outruns) noteGesture("birthsOutrun");
  onOrder({ type: "trainTroop", troop, count });
}

/**
 * Un toucher sur une cellule fille : elle est choisie, sa fiche ne s’ouvre plus (ADR 0131) ; la
 * barre du bas la fait naître. Compté (geste `troopSheet`, C-17).
 */
export function pickTroop(troop: TroopId, choose: (troop: TroopId) => void): void {
  choose(troop);
  noteGesture("troopSheet");
}
