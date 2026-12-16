/**
 * Le Centrosome (ADR 0096, ADR 0131) : ce qu'il montre, tiré du moteur. Ce que mangent les
 * cellules filles par heure, les lots qui naissent avec le temps qui reste et l'heure de fin, ce
 * que vaut une cellule fille. Aucune règle ici : les durées, l'entretien et les forces viennent de `core`.
 */
import { birthSchedule, birthUpkeep, troopDefense, trainMs, upkeepRate } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, STRONG_AGAINST } from "@o27/data";
import type { Order, PreyKind, TroopId } from "@o27/data";
import { leftHoles } from "./doneAt";
import { noteGesture } from "./gestures";
import { fillText } from "./researchTree";
import type { Lang } from "./text";
import { formatCount, formatCountdown, formatDuration, formatPerHour, translate } from "./text";

const HOUR_MS = 3_600_000;

/**
 * Ce qu'une cellule fille vaut, sur sa ligne du Centrosome (ADR 0131) : son attaque, sa défense,
 * le temps de naître ; et, dans la barre du bas, contre quelle proie elle frappe plus fort.
 */
export interface TroopSheet {
  readonly attack: number;
  readonly defense: number;
  readonly birthMs: number;
  /** La sorte de proie qu'elle frappe deux fois plus fort ; `null` : aucune. */
  readonly strong: PreyKind | null;
}

export function troopSheet(state: PlayerState, troop: TroopId): TroopSheet {
  const data = BALANCE.troops[troop];
  return {
    attack: data.power,
    defense: troopDefense(troop),
    birthMs: trainMs(state, troop),
    strong: STRONG_AGAINST[troop],
  };
}

/** Ce que mangent toutes les cellules filles vivantes, en millionièmes de sucre par heure. */
export function upkeepPerHour(state: PlayerState): number {
  return upkeepRate(state) * HOUR_MS;
}

/**
 * L'entretien écrit en tête du Centrosome : « −1 001 / h » ; « 0 / h », sans signe moins, quand
 * aucune cellule fille ne mange.
 */
export function upkeepLabel(state: PlayerState, lang: Lang): string {
  const perHour = upkeepPerHour(state);
  if (perHour === 0)
    return fillText(translate(lang, "centro.stat.eatsValue"), { n: formatCount(0, lang) });
  return fillText(translate(lang, "centro.perHour"), { n: formatPerHour(perHour, lang) });
}

/** Les cellules filles qui vont naître : le lot en cours et la file. */
export function birthsWaiting(state: PlayerState): number {
  return birthSchedule(state).reduce((sum, batch) => sum + batch.count, 0);
}

/** Un temps qui reste : « 45 s », « 12 min 30 » sous l'heure, « 5 h 12 », « 2 j 3 h » au-delà. */
function leftText(ms: number, lang: Lang): string {
  return ms < HOUR_MS ? formatDuration(ms, lang) : formatCountdown(ms, lang);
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

/** Ce qu'ajoutent des naissances à l'entretien, écrit, et si la production ne suivrait plus. */
export interface BirthUpkeepLine {
  readonly text: string;
  readonly outruns: boolean;
}

/**
 * Sous le prix d'une naissance, après « Entretien » : « +32 / h », pris au moteur (`birthUpkeep`, ADR 0103),
 * et la famine qui viendrait si la production ne suivait plus.
 */
export function birthUpkeepLine(
  state: PlayerState,
  troop: TroopId,
  count: number,
  lang: Lang,
): BirthUpkeepLine {
  const upkeep = birthUpkeep(state, troop, count);
  const text = fillText(translate(lang, "centro.upkeepAdds"), {
    n: formatPerHour(upkeep.addedPerHour, lang),
  });
  return { text, outruns: upkeep.outruns };
}

/**
 * Un toucher sur une cellule fille : elle est choisie, sa fiche ne s’ouvre plus (ADR 0131) ; la
 * barre du bas la fait naître. Compté (geste `troopSheet`, C-17).
 */
export function pickTroop(troop: TroopId, choose: (troop: TroopId) => void): void {
  choose(troop);
  noteGesture("troopSheet");
}
