import { BALANCE } from "@o27/data";
import type { HeroId, Order, OrderType, TroopId } from "@o27/data";
import type { OrderErrorCode, PlayerState, Sortie } from "./types";
import { energyAt } from "./world";

export const SORTIE_ORDERS: readonly OrderType[] = [
  "sendExpedition",
  "gather",
  "sendHunt",
  "huntPredator",
  "tamePredator",
  "huntLeviathan",
  "sendRaid",
];

export type SortieType = Sortie["type"];
export type SortieOf<T extends SortieType> = Extract<Sortie, { readonly type: T }>;
export type GroupSortie = SortieOf<"hunt" | "raid">;
type Counts = Readonly<Record<TroopId, number>>;

export type SortiePhase = "going" | "fighting" | "waiting" | "returning";

export interface SortieView {
  readonly type: SortieType;
  readonly target: string;
  readonly phase: SortiePhase;
  readonly startedAt: number;
  readonly arrivesAt: number | null;
  readonly resolveAt: number | null;
  readonly returnsAt: number;
  readonly party: Counts | null;
  readonly leader: HeroId | null;
  readonly auto: boolean;
  readonly cancelled: boolean;
  readonly won: boolean | null;
  readonly canCancel: boolean;
  readonly canStrike: boolean;
}

export interface SortieSlots {
  readonly total: number;
  readonly used: number;
  readonly free: number;
  readonly nextBackAt: number | null;
}

export type SortieRefusal =
  | { readonly reason: "sameTarget"; readonly backAt: number }
  | { readonly reason: "sortiesFull"; readonly places: number; readonly backAt: number };

export function sortieTarget(sortie: Sortie): string {
  if (sortie.type === "expedition") return sortie.place;
  return sortie.type === "hunt" ? sortie.prey : sortie.rival;
}

export function sortiesOf<T extends SortieType>(
  state: Pick<PlayerState, "sorties">,
  type: T,
): readonly SortieOf<T>[] {
  return state.sorties.filter((sortie): sortie is SortieOf<T> => sortie.type === type);
}

export function firstSortie<T extends SortieType>(
  state: Pick<PlayerState, "sorties">,
  type: T,
): SortieOf<T> | null {
  return sortiesOf(state, type)[0] ?? null;
}

export function raidsBackAt(state: Pick<PlayerState, "sorties">): number | null {
  const backs = sortiesOf(state, "raid").map((raid) => raid.returnsAt);
  return backs.length === 0 ? null : Math.max(...backs);
}

export function groupsOut(state: Pick<PlayerState, "sorties">): readonly GroupSortie[] {
  return state.sorties.filter((sortie): sortie is GroupSortie => sortie.type !== "expedition");
}

export function sortieTo(state: Pick<PlayerState, "sorties">, target: string): Sortie | null {
  return state.sorties.find((sortie) => sortieTarget(sortie) === target) ?? null;
}

export function sortieAt<T extends SortieType>(
  state: Pick<PlayerState, "sorties">,
  type: T,
  target: string,
): SortieOf<T> | null {
  return sortiesOf(state, type).find((sortie) => sortieTarget(sortie) === target) ?? null;
}

export function isTaming(state: Pick<PlayerState, "sorties">): boolean {
  return sortiesOf(state, "hunt").some(
    (hunt) => hunt.taming !== undefined && !hunt.cancelled && hunt.outcome?.won !== false,
  );
}

export function addSortie(state: PlayerState, sortie: Sortie): PlayerState {
  return { ...state, sorties: [...state.sorties, sortie] };
}

export function updateSortie(state: PlayerState, sortie: Sortie): PlayerState {
  const target = sortieTarget(sortie);
  return {
    ...state,
    sorties: state.sorties.map((entry) => (sortieTarget(entry) === target ? sortie : entry)),
  };
}

export function removeSortie(state: PlayerState, sortie: Sortie): PlayerState {
  const target = sortieTarget(sortie);
  return { ...state, sorties: state.sorties.filter((entry) => sortieTarget(entry) !== target) };
}

export function fallen(sortie: GroupSortie, troop: TroopId): number {
  return sortie.outcome?.losses[troop] ?? 0;
}

export function sortieArrival(sortie: Sortie): number {
  if (sortie.type !== "expedition") return sortie.arrivesAt;
  return sortie.startedAt + (sortie.returnsAt - sortie.startedAt) / 2;
}

function phaseOf(sortie: Sortie, now: number): SortiePhase {
  if (sortie.cancelled) return "returning";
  if (sortie.type !== "expedition" && sortie.outcome !== null) return "returning";
  if (now < sortieArrival(sortie)) return "going";
  if (sortie.type === "expedition") return "returning";
  return now < sortie.resolveAt ? "fighting" : "waiting";
}

export function canCancelSortie(sortie: Sortie, now: number): boolean {
  return sortie.type === "expedition" ? !sortie.cancelled : phaseOf(sortie, now) === "going";
}

export function canStrikeSortie(sortie: Sortie, now: number): boolean {
  if (phaseOf(sortie, now) !== "fighting") return false;
  return sortie.type !== "raid" || sortie.struck !== true;
}

export function fightingSortie<T extends "hunt" | "raid">(
  state: PlayerState,
  type: T,
): SortieOf<T> | null {
  const [first] = groupsOut(state)
    .filter((sortie) => sortie.type === type && canStrikeSortie(sortie, state.now))
    .sort((one, other) => one.resolveAt - other.resolveAt);
  return sortiesOf(state, type).find((sortie) => sortie === first) ?? null;
}

export function sortieView(sortie: Sortie, now: number): SortieView {
  const group = sortie.type === "expedition" ? null : sortie;
  return {
    type: sortie.type,
    target: sortieTarget(sortie),
    phase: phaseOf(sortie, now),
    startedAt: sortie.startedAt,
    arrivesAt: group?.arrivesAt ?? null,
    resolveAt: group?.resolveAt ?? null,
    returnsAt: sortie.returnsAt,
    party: group?.party ?? null,
    leader: group?.leader ?? null,
    auto: sortie.type === "expedition" && sortie.auto === true,
    cancelled: sortie.cancelled,
    won: group?.outcome?.won ?? null,
    canCancel: canCancelSortie(sortie, now),
    canStrike: canStrikeSortie(sortie, now),
  };
}

export function sortieViews(state: PlayerState): readonly SortieView[] {
  return state.sorties.map((sortie) => sortieView(sortie, state.now));
}

function relaunchCost(trip: SortieOf<"expedition">): number {
  return /^[dv]:/.test(trip.place)
    ? BALANCE.ocean.deposit.energy
    : Math.min(...BALANCE.expedition.bands.map((band) => band.energy));
}

function relaunched(state: PlayerState): Sortie | null {
  if (!state.autoHarvest) return null;
  const trips = [...sortiesOf(state, "expedition")].sort(
    (one, other) => one.returnsAt - other.returnsAt,
  );
  const next =
    trips.find((trip) => trip.auto === true) ?? trips.find((trip) => !trip.cancelled) ?? null;
  if (next === null || next.cancelled) return null;
  return energyAt(state, next.returnsAt).energy < relaunchCost(next) ? null : next;
}

export function sortieSlots(state: PlayerState): SortieSlots {
  const total = BALANCE.sorties.places;
  const used = state.sorties.length;
  const kept = relaunched(state);
  const backs = state.sorties.filter((sortie) => sortie !== kept).map((sortie) => sortie.returnsAt);
  return {
    total,
    used,
    free: Math.max(0, total - used),
    nextBackAt: backs.length === 0 ? null : Math.min(...backs),
  };
}

export function sortieRefusal(state: PlayerState, target: string): SortieRefusal | null {
  const same = sortieTo(state, target);
  if (same !== null) return { reason: "sameTarget", backAt: same.returnsAt };
  const slots = sortieSlots(state);
  if (slots.free > 0 || slots.nextBackAt === null) return null;
  return { reason: "sortiesFull", places: slots.total, backAt: slots.nextBackAt };
}

const NOT_OUT = { expedition: "noExpedition", hunt: "noHunt", raid: "noRaid" } as const;

export function pickSortie<T extends SortieType>(
  state: PlayerState,
  type: T,
  target: string | undefined,
  ready: (sortie: Sortie, now: number) => boolean,
): SortieOf<T> | { readonly error: OrderErrorCode } {
  const active = sortiesOf(state, type).filter((sortie) => !sortie.cancelled);
  const none = { error: NOT_OUT[type] };
  if (target !== undefined) {
    return active.find((sortie) => sortieTarget(sortie) === target) ?? none;
  }
  const able = active.filter((sortie) => ready(sortie, state.now));
  if (able.length > 1) return { error: "whichSortie" };
  return able[0] ?? active[0] ?? none;
}

const RECALL = { expedition: "cancelExpedition", hunt: "cancelHunt", raid: "cancelRaid" } as const;
const STRIKE = { hunt: "strikeHunt", raid: "strikeRaid" } as const;

type Aiming = Pick<PlayerState, "sorties" | "autoHarvest">;

function aimAt(state: Aiming, sortie: Sortie): { readonly target?: string } {
  const doubt =
    sortiesOf(state, sortie.type).length > 1 || (sortie.type === "expedition" && state.autoHarvest);
  return doubt ? { target: sortieTarget(sortie) } : {};
}

export function recallOrder(state: Aiming, sortie: Sortie): Order {
  return { type: RECALL[sortie.type], ...aimAt(state, sortie) };
}

export function strikeOrder(state: Aiming, sortie: GroupSortie): Order {
  return { type: STRIKE[sortie.type], ...aimAt(state, sortie) };
}
