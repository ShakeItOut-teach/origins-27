/**
 * Les mesures d'équilibre que les tests des robots prennent sur une saison (ADR 0145). Chacune se
 * joue dans un monde à chaque `pnpm check`, et dans les huit mondes de `packages/bots/mondes` en
 * CI, où l'on en prend la médiane : sur une seule graine, une retouche minime faisait passer ces
 * mesures d'un côté à l'autre de leur seuil. Les seuils sont les mêmes partout.
 */
import {
  advance,
  capacity,
  cellPower,
  seasonEndsAt,
  tournamentEntry,
  tournamentMeeting,
} from "@o27/core";
import type { OrderResult, PlayerState, TournamentEntry } from "@o27/core";
import { APEX_LINEAGES, TOURNAMENT } from "@o27/data";
import type { ApexLineage, Order } from "@o27/data";
import { simulateHuman } from "./human";
import type { HumanOptions, HumanReport } from "./human";
import type { Closing } from "./profiles";

const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;
const SEASON_START = 1_800_000_000_000;

/** La réserve est pleine : le sucre ou les briques à 95 % ou plus. */
export function storeFull(state: PlayerState): boolean {
  return (["sugar", "bricks"] as const).some(
    (id) => state.resources[id] * 100 >= capacity(state, id) * 95,
  );
}

/**
 * Regarde la réserve à l'ouverture de chaque connexion, à partir du jour 10 (ADR 0080). Une
 * nouvelle connexion : plus de vingt minutes depuis le dernier ordre tenté.
 */
export function reserveWatch(): {
  readonly order: (order: Order, result: OrderResult, before: PlayerState) => void;
  readonly opened: boolean[];
} {
  const opened: boolean[] = [];
  let last = 0;
  return {
    opened,
    order(_order, _result, before) {
      const opening = before.now - last > 20 * MINUTE_MS;
      if (opening && before.now >= SEASON_START + 9 * DAY_MS) opened.push(storeFull(before));
      last = before.now;
    },
  };
}

/** Une saison jouée, et la partie figée à la fermeture du monde. */
export function closedSeason(options: HumanOptions): {
  readonly report: HumanReport;
  readonly frozen: PlayerState;
} {
  // Rempli par les rappels du robot : un objet, pour que le compilateur ne le croie pas toujours vide.
  const closed: { state: PlayerState | null } = { state: null };
  const report = simulateHuman({
    ...options,
    observe: {
      ...options.observe,
      dayEnd(state, day) {
        options.observe?.dayEnd?.(state, day);
        if (day === options.days) closed.state = advance(state, seasonEndsAt(state)).state;
      },
    },
  });
  if (closed.state === null) throw new Error("saison sans fermeture");
  return { report, frozen: closed.state };
}

/** L'entrée d'une partie figée ; « s'il était APEX » pour une partie restée dans l'eau. */
export function entryOf(state: PlayerState, slot: number): TournamentEntry {
  const apex = state.apex ?? { endsAt: seasonEndsAt(state), place: 0 };
  const landed = { ...state, apex: { ...apex, place: Math.max(1, apex.place) } };
  const found = tournamentEntry(landed);
  if (found === null) throw new Error("entrée attendue");
  return { ...found, slot, landedAt: slot };
}

/** La même armée dans une autre lignée : seule l'unité APEX change. */
function asLineage(state: PlayerState, entry: TournamentEntry, lineage: ApexLineage, slot: number) {
  const split = TOURNAMENT.lineages[lineage];
  const base = cellPower(state);
  return {
    ...entry,
    lineage,
    slot,
    landedAt: 0,
    apex: {
      attack: Math.floor((base * split.attackPercent) / 100),
      defense: Math.floor((base * split.defensePercent) / 100),
    },
  };
}

/**
 * À armée égale, le plus grand nombre de rencontres qu'une lignée gagne contre les autres. Chaque
 * rencontre se joue dans les deux ordres : une rencontre que seul le départage décide compte ½.
 */
export function bestLineageWins(frozen: PlayerState): number {
  const entry = entryOf(frozen, 0);
  const wins = APEX_LINEAGES.map(() => 0);
  APEX_LINEAGES.forEach((one, i) => {
    APEX_LINEAGES.forEach((other, j) => {
      if (j <= i) return;
      const ahead = tournamentMeeting(
        asLineage(frozen, entry, one, 1),
        asLineage(frozen, entry, other, 2),
      );
      const behind = tournamentMeeting(
        asLineage(frozen, entry, other, 1),
        asLineage(frozen, entry, one, 2),
      );
      const first = (ahead.points[0] >= 2 ? 0.5 : 0) + (behind.points[1] >= 2 ? 0.5 : 0);
      wins[i] = (wins[i] ?? 0) + first;
      wins[j] = (wins[j] ?? 0) + 1 - first;
    });
  });
  return Math.max(...wins);
}

/**
 * Le pilleur finit-il devant le récolteur ? D'abord au rang. Quand les deux finissent au même
 * rang (le plus souvent tous deux premiers : le rang sature et ne départage plus rien), on les
 * départage par la puissance, avec le seuil du test : 25 % de plus (ADR 0145).
 */
export function raiderAhead(raider: Closing, farmer: Closing): boolean {
  if (raider.rank !== farmer.rank) return raider.rank < farmer.rank;
  return raider.power * 100 > farmer.power * 125;
}

/** La médiane : la valeur du milieu, ou la moyenne des deux du milieu. */
export function median(values: readonly number[]): number {
  if (values.length === 0) throw new Error("médiane d'une liste vide");
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const high = sorted[middle] ?? 0;
  return sorted.length % 2 === 1 ? high : ((sorted[middle - 1] ?? 0) + high) / 2;
}
