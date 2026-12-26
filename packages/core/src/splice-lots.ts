import { BALANCE, RESOURCE_IDS, TROOP_IDS } from "@o27/data";
import type { ResourceId, TroopId } from "@o27/data";
import type { PlayerState, SpliceLot, Splicing } from "./types";

export function spliceLots(state: PlayerState): readonly SpliceLot[] {
  return state.splicing?.lots ?? [];
}

export function lockedIn(state: PlayerState, troop: TroopId): number {
  return spliceLots(state).reduce((sum, lot) => sum + (lot.troop === troop ? lot.remaining : 0), 0);
}

export function lockedSize(state: PlayerState): number {
  return spliceLots(state).reduce((sum, lot) => sum + lot.remaining, 0);
}

export function spliceEnding(
  troops: Readonly<Record<TroopId, number>>,
  state: PlayerState,
): Record<TroopId, number> {
  const ending = { ...troops };
  for (const lot of spliceLots(state)) ending[lot.into] += lot.remaining;
  return ending;
}

export function groupOf(lot: SpliceLot): number {
  return Math.min(lot.remaining, Math.ceil(lot.count / BALANCE.splicing.groupsPerLot));
}

export function priceShare(
  lot: SpliceLot,
  count: number,
  percent: number,
): Record<ResourceId, number> {
  return Object.fromEntries(
    RESOURCE_IDS.map((id) => [id, Math.floor((lot.price[id] * percent) / 100) * count]),
  ) as Record<ResourceId, number>;
}

function withLots(splicing: Splicing, lots: readonly SpliceLot[]): Splicing | null {
  return lots.length === 0 ? null : { ...splicing, lots };
}

export function withdrawLast(state: PlayerState, count: number, percent: number): PlayerState {
  const { splicing } = state;
  const last = splicing?.lots.at(-1);
  if (splicing === null || last === undefined) return state;
  const before = splicing.lots.slice(0, -1);
  const left = last.remaining - count;
  const back = priceShare(last, count, percent);
  const resources = { ...state.resources };
  for (const id of RESOURCE_IDS) resources[id] += back[id];
  const lots = left > 0 ? [...before, { ...last, remaining: left }] : before;
  return { ...state, resources, splicing: withLots(splicing, lots) };
}

export function starveLocked(state: PlayerState, count: number): PlayerState {
  let current = state;
  let left = count;
  for (let last = spliceLots(current).at(-1); left > 0 && last !== undefined;) {
    const dead = Math.min(left, last.remaining);
    current = withdrawLast(current, dead, BALANCE.splicing.refundPercent);
    left -= dead;
    last = spliceLots(current).at(-1);
  }
  return current;
}

export function lockedParts(state: PlayerState): number {
  return TROOP_IDS.reduce((sum, id) => sum + lockedIn(state, id) * BALANCE.troops[id].upkeep, 0);
}
