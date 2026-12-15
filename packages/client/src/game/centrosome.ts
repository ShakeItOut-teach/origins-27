/**
 * Le Centrosome (ADR 0096) : ce que sa fiche montre, tiré du moteur. Ce qu'on a et ce que cela
 * mange par heure, les lots qui naissent avec le temps qui reste et l'heure de fin, la fiche
 * d'une cellule fille. Aucune règle ici : les durées, l'entretien et les forces viennent de `core`.
 */
import {
  birthSchedule,
  birthUpkeep,
  troopCarry,
  troopDefense,
  trainMs,
  troopUpkeepPerHour,
  troopsOwned,
  upkeepRate,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, STRONG_AGAINST, TROOP_IDS } from "@o27/data";
import type { GeneFamily, Order, PreyKind, TroopId } from "@o27/data";
import { leftHoles } from "./doneAt";
import { noteGesture } from "./gestures";
import { fillText } from "./researchTree";
import type { Lang } from "./text";
import { formatCount, formatCountdown, formatDuration, formatPerHour, translate } from "./text";

const HOUR_MS = 3_600_000;

/** La fiche d'une cellule fille : ce qu'elle vaut, ce qu'elle mange seule, le temps de naître. */
export interface TroopSheet {
  readonly attack: number;
  readonly defense: number;
  /** Ce qu'elle porte au pillage, en millionièmes de sucre (une brique en pèse deux). */
  readonly carry: number;
  /** Ce qu'elle mange à elle seule, en millionièmes de sucre par heure. */
  readonly eatsPerHour: number;
  readonly birthMs: number;
  /** La sorte de proie qu'elle frappe deux fois plus fort ; `null` : aucune. */
  readonly strong: PreyKind | null;
}

export function troopSheet(state: PlayerState, troop: TroopId): TroopSheet {
  const data = BALANCE.troops[troop];
  return {
    attack: data.power,
    defense: troopDefense(troop),
    carry: troopCarry(state, troop),
    eatsPerHour: troopUpkeepPerHour(state, troop),
    birthMs: trainMs(state, troop),
    strong: STRONG_AGAINST[troop],
  };
}

/** La force de toutes les cellules filles vivantes, d'un coup d'œil, en tête du Centrosome. */
export interface TroopForce {
  readonly attack: number;
  readonly defense: number;
  /** Ce qu'elles portent ensemble, en millionièmes de sucre. */
  readonly carry: number;
}

/** Les vivantes d'une sorte : à la maison, et en sortie moins celles que le combat a tuées. */
function aliveOf(state: PlayerState, troop: TroopId): number {
  let count = state.troops[troop];
  for (const trip of [state.hunt, state.raid]) {
    if (trip === null) continue;
    count += trip.party[troop] - (trip.outcome?.losses[troop] ?? 0);
  }
  return count;
}

/** Attaque, défense et port de toutes les vivantes, chacune comptée avec sa fiche. */
export function troopForce(state: PlayerState): TroopForce {
  let attack = 0;
  let defense = 0;
  let carry = 0;
  for (const troop of TROOP_IDS) {
    const count = aliveOf(state, troop);
    if (count <= 0) continue;
    const sheet = troopSheet(state, troop);
    attack += count * sheet.attack;
    defense += count * sheet.defense;
    carry += count * sheet.carry;
  }
  return { attack, defense, carry };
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

/** Les cellules filles vivantes, à la maison comme en sortie, sans celles qui vont naître. */
export function troopsAlive(state: PlayerState): number {
  return troopsOwned(state) - birthsWaiting(state);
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
 * Ce qui manque pour faire naître une cellule fille fermée : « Il manque 1 gène : Prédation ».
 * La phrase est écrite pour le nombre, jamais « gène(s) » (charte, G-35).
 */
export function geneMissingText(missing: number, family: GeneFamily, lang: Lang): string {
  const key = missing === 1 ? "state.geneMissingOne" : "state.geneMissing";
  return fillText(translate(lang, key), {
    n: String(missing),
    family: translate(lang, `family.${family}.name`),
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

/** Un toucher sur une cellule fille : sa fiche s’ouvre, compté (geste `troopSheet`, C-17). */
export function pickTroop(troop: TroopId, choose: (troop: TroopId) => void): void {
  choose(troop);
  noteGesture("troopSheet");
}

/** Un toucher sur « Fermées » : déplier est compté (geste `lockedTroops`, règle C-17), replier non. */
export function unfoldClosed(open: boolean): boolean {
  if (!open) noteGesture("lockedTroops");
  return !open;
}
