/**
 * Les calculs du journal des rapports : ses onglets, et le lot 2 du confort de jeu (ADR 0082) —
 * les récoltes à la suite réunies (QV-04), les rapports d'un seul rival (QV-05), la force qui
 * manquait après une défaite (QV-06) et « Refaire » (QV-08). Le moteur reste seul juge de ce
 * qui part.
 */
import {
  aliveParty,
  lockedIn,
  applyOrder,
  battleAdvice,
  crowdStamp,
  heldAt,
  higherRivals,
  occupantSince,
  partyOf,
  totalPower,
  sortieTarget,
} from "@o27/core";
import type { OrderErrorCode, PlayerState, Report } from "@o27/core";
import { foeTime } from "./reportText";
import { TROOP_IDS } from "@o27/data";
import type { Order, TextKey } from "@o27/data";
import { preyTarget } from "./partyMemory";
import { keptPer } from "./recheck";
import type { Reading } from "./recheck";
import { sortieBlocked } from "./sortieText";
import { translate } from "./text";
import type { Lang } from "./text";

/** Les onglets du journal : tout, les combats, les récoltes. */
export type JournalTab = "all" | "fights" | "harvests";

export function inTab(tab: JournalTab, report: Report): boolean {
  if (tab === "all") return true;
  return tab === "harvests" ? report.kind === "harvest" : report.kind !== "harvest";
}

export type JournalEntry =
  | { readonly kind: "one"; readonly report: Report }
  | {
      readonly kind: "harvests";
      readonly reports: readonly Report[];
      readonly sugar: number;
      readonly bricks: number;
      readonly proteins: number;
      readonly lost: number;
    };

/** Réunit les récoltes rentrées à la suite (deux ou plus) en une ligne ; le reste un par un. */
export function groupHarvests(reports: readonly Report[]): JournalEntry[] {
  const entries: JournalEntry[] = [];
  let run: Report[] = [];
  const close = (): void => {
    if (run.length === 1 && run[0] !== undefined) entries.push({ kind: "one", report: run[0] });
    if (run.length > 1) {
      const sum = (pick: (report: Report) => number): number =>
        run.reduce((total, report) => total + pick(report), 0);
      entries.push({
        kind: "harvests",
        reports: run,
        sugar: sum((r) => r.sugar),
        bricks: sum((r) => r.bricks),
        proteins: sum((r) => r.proteins),
        lost: sum((r) => r.lost),
      });
    }
    run = [];
  };
  for (const report of reports) {
    if (report.kind === "harvest") {
      run.push(report);
      continue;
    }
    close();
    entries.push({ kind: "one", report });
  }
  close();
  return entries;
}

/** Le rival d'un rapport, s'il en a un : attaque donnée, reçue, renforts ou espionnage. */
export function foeOf(report: Report): string | null {
  const withRival = (["raid", "defense", "escort", "spy"] as const).some(
    (kind) => kind === report.kind,
  );
  return withRival && report.who !== "" ? report.who : null;
}

export function foeReports(reports: readonly Report[], foe: Report, since: number): Report[] {
  const met = (report: Report): boolean => heldAt(since, foeTime(report));
  return reports.filter((report) => foeOf(report) === foe.who && met(report) === met(foe));
}

/**
 * La force qui manquait pour gagner une attaque ou une chasse perdue, telle que le moteur la
 * compte (pas de hasard : l'attaquant doit dépasser la garde). `null` sans détail du combat.
 */
export function missingForce(report: Report): number | null {
  const battle = report.battle;
  if (report.won || battle === undefined || battle.mine !== "attacker") return null;
  if (report.kind !== "raid" && report.kind !== "hunt") return null;
  return battleAdvice(battle, report.kind).missing;
}

/** Le même envoi que dans le rapport : même cible, même troupe. `null` si on ne sait pas le refaire. */
export function againOrder(report: Report): Order | null {
  const battle = report.battle;
  if (battle === undefined || battle.mine !== "attacker" || report.who === "") return null;
  const party = partyOf();
  for (const line of battle.attacker.troops) party[line.troop] += line.count;
  if (report.kind === "raid") return { type: "sendRaid", rival: report.who, party };
  if (report.kind !== "hunt") return null;
  if (preyTarget(report.who) === "leviathan") {
    return { type: "huntLeviathan", event: report.who, party };
  }
  return report.who.startsWith("p:")
    ? { type: "huntPredator", predator: report.who, party }
    : { type: "sendHunt", prey: report.who, party };
}

/**
 * Ce que « Refaire » montre sous un rapport : le bouton, avec l'ordre que le moteur accepte et
 * l'énergie qu'il dépensera (G-20, le coût avant l'action), ou le refus.
 */
export type AgainChoice =
  | { readonly order: Order; readonly refusal: null; readonly energy: number }
  | { readonly order: null; readonly refusal: OrderErrorCode };

/** `null` quand il n'y a rien à refaire, ou que l'écran ne sait pas envoyer d'ordre. */
export function againChoice(
  state: PlayerState,
  report: Report,
  canOrder: boolean,
): AgainChoice | null {
  const order = canOrder ? againOrder(report) : null;
  if (order === null) return null;
  if (report.kind === "raid" && !heldAt(occupantSince(state, report.who), foeTime(report))) {
    return { order: null, refusal: "unknownRival" };
  }
  const result = applyOrder(state, order, state.now);
  // L'énergie dépensée, lue dans l'état que rend le moteur : l'écran ne refait pas le prix.
  if (result.ok) return { order, refusal: null, energy: state.energy - result.state.energy };
  const isHigher =
    result.error === "unknownRival" && higherRivals(state).some(({ id }) => id === report.who);
  return { order: null, refusal: isHigher ? "zoneClosed" : result.error };
}

const keptAgain = keptPer<AgainChoice | null>();

/**
 * Ce que l'envoi lit dans l'état. Les troupes et la puissance sont dans la clé, pas dans les
 * quantités : plus fort, on peut devenir trop fort pour une cible humaine (`tooWeak`).
 * Seule l'énergie qui remonte attend la seconde suivante.
 */
export function againReading(state: PlayerState, canOrder: boolean): Reading {
  return {
    key: [
      canOrder,
      state.tier,
      state.zone,
      state.alliance?.banner ?? "",
      crowdStamp(state),
      totalPower(state),
      ...state.sorties.map(sortieTarget),
      state.move === null,
      state.place?.x ?? "",
      state.place?.y ?? "",
      ...Object.values(state.troops),
    ].join(","),
    amounts: [state.energy],
  };
}

/**
 * `againChoice`, demandé au moteur au plus une fois par seconde de jeu pour chaque rapport
 * (QV-02 bis) : jusqu’à quarante rapports à chaque rendu, c’était le plus lourd du journal.
 */
export function againChoiceKept(
  state: PlayerState,
  report: Report,
  canOrder: boolean,
): AgainChoice | null {
  const reading = againReading(state, canOrder);
  return keptAgain(report, state.now, reading, () => againChoice(state, report, canOrder));
}

export function againRefusal(
  state: PlayerState,
  report: Report,
  refusal: OrderErrorCode,
  lang: Lang,
): string {
  const out = refusal === "sortiesFull" || refusal === "sameTarget";
  const text = out ? sortieBlocked(state, report.who, lang) : null;
  if (text !== null) return text;
  const order = againOrder(report);
  if (refusal === "noTroops" && cellsOut(state, order))
    return translate(lang, lacksLocked(state, order) ? "again.cellsSplicing" : "again.cellsOut");
  const beaten = refusal === "placeResting" && order !== null ? BEATEN[order.type] : undefined;
  return translate(lang, beaten ?? REFUSALS[refusal] ?? "again.other");
}

function cellsOut(state: PlayerState, order: Order | null): boolean {
  if (order === null || !("party" in order)) return false;
  const alive = aliveParty(state);
  return TROOP_IDS.every((id) => alive[id] >= order.party[id]);
}

function lacksLocked(state: PlayerState, order: Order | null): boolean {
  if (order === null || !("party" in order)) return false;
  return TROOP_IDS.every((id) => state.troops[id] + lockedIn(state, id) >= order.party[id]);
}

const BEATEN: Partial<Record<Order["type"], TextKey>> = {
  huntLeviathan: "event.leviathan.beaten",
  huntPredator: "again.gone",
};

const REFUSALS: Partial<Record<OrderErrorCode, TextKey>> = {
  moving: "state.moving",
  noEnergy: "state.noEnergy",
  noTroops: "again.noTroops",
  unknownPrey: "again.gone",
  unknownPredator: "again.gone",
  unknownEvent: "again.gone",
  unknownRival: "again.gone",
  zoneClosed: "state.zoneClosed",
  placeResting: "again.resting",
  rivalClosed: "again.resting",
};
