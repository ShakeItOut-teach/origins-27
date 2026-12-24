import { groupLeft, recalledAt, sortieArrival, sortieView } from "@o27/core";
import type { Party, PlayerState, Sortie, SortiePhase, SortieView } from "@o27/core";
import { BALANCE, PLACE_RESOURCE, RESOURCE_IDS } from "@o27/data";
import type { ResourceId } from "@o27/data";
import { filamentReach } from "./mapLayout";
import type { TripTimes } from "./mapLayout";

export type MarchPhase = "out" | "fight" | "back";

export interface CutTrip {
  readonly target: string;
  readonly phase: MarchPhase;
  readonly reach: number;
  readonly leftMs: number;
  readonly times: TripTimes;
  readonly party: Party | null;
  readonly left: Party | null;
  readonly load: ResourceId | null;
}

export const MARCH_PHASES: Readonly<Record<SortiePhase, MarchPhase>> = {
  going: "out",
  fighting: "fight",
  waiting: "fight",
  returning: "back",
};

function leftOf(sortie: Sortie): Party | null {
  if (sortie.type === "expedition" || sortie.outcome === null) return null;
  return groupLeft(sortie);
}

function loadOf(sortie: Sortie): ResourceId | null {
  if (sortie.cancelled) return null;
  if (sortie.type === "expedition") return PLACE_RESOURCE[sortie.kind];
  if (sortie.outcome?.won !== true) return null;
  if (sortie.type === "hunt") return sortie.proteins > 0 ? "proteins" : null;
  const [most] = RESOURCE_IDS.filter((id) => sortie[id] > 0).sort((a, b) => sortie[b] - sortie[a]);
  return most ?? null;
}

function recallOf(sortie: Sortie): { readonly recalledAt?: number } {
  if (!sortie.cancelled) return {};
  const planned = sortie.type === "expedition" ? sortie.plannedReturnsAt : undefined;
  return { recalledAt: recalledAt(sortie.startedAt, sortie.returnsAt, planned) };
}

function timesOf(sortie: Sortie, view: SortieView): TripTimes {
  const { startedAt, returnsAt, cancelled } = sortie;
  const arrivesAt = sortieArrival(sortie);
  if (view.phase === "waiting") {
    return { startedAt, arrivesAt, leavesAt: Infinity, returnsAt: Infinity, cancelled };
  }
  const leavesAt = view.resolveAt ?? arrivesAt;
  return { startedAt, arrivesAt, leavesAt, returnsAt, cancelled, ...recallOf(sortie) };
}

function tripOf(sortie: Sortie, now: number): CutTrip {
  const view = sortieView(sortie, now);
  const phase = MARCH_PHASES[view.phase];
  const until = phase === "out" ? sortieArrival(sortie) : phase === "back" ? view.returnsAt : now;
  const times = timesOf(sortie, view);
  return {
    target: view.target,
    phase,
    reach: filamentReach(times, BALANCE.expedition.cancelSpeedup, now),
    leftMs: Math.max(0, until - now),
    times,
    party: view.party,
    left: leftOf(sortie),
    load: loadOf(sortie),
  };
}

export function cutTrips(state: PlayerState): CutTrip[] {
  return state.sorties
    .map((sortie) => tripOf(sortie, state.now))
    .filter((trip) => trip.phase !== "back" || trip.leftMs > 0);
}
