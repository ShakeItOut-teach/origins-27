import { BALANCE, RESOURCE_IDS, TROOP_NEXT, UNDO } from "@o27/data";
import type { ResourceId, TroopId } from "@o27/data";
import { transformSpeedPercent } from "./buildings";
import { freeTroops } from "./guards";
import { birthMsAt } from "./hunt";
import { organelleOpen } from "./open-organelles";
import { birthUpkeep } from "./reserves";
import type { BirthUpkeep } from "./reserves";
import { groupOf, priceShare, spliceLots, withdrawLast } from "./splice-lots";
import { spliceSteps } from "./splice-steps";
import { rankAcquired } from "./troop-ranks";
import { MICRO } from "./types";
import type { OrderErrorCode, PlayerState, SpliceLot, Step } from "./types";

type Price = Readonly<Record<ResourceId, number>>;

export function spliceNext(state: PlayerState, troop: TroopId): TroopId | null {
  const next = TROOP_NEXT[troop];
  return next !== undefined && rankAcquired(state, next) ? next : null;
}

export function spliceTop(state: PlayerState, troop: TroopId): TroopId | null {
  let top = spliceNext(state, troop);
  for (let next = top; next !== null; next = spliceNext(state, next)) top = next;
  return top;
}

export function spliceCost(troop: TroopId, into: TroopId, count: number): Price {
  const price: Record<ResourceId, number> = { sugar: 0, bricks: 0, proteins: 0 };
  for (const step of spliceSteps(troop, into)) {
    const { cost, proteins } = BALANCE.troops[step];
    price.sugar += cost.sugar;
    price.bricks += cost.bricks;
    price.proteins += proteins;
  }
  for (const id of RESOURCE_IDS) {
    price[id] = Math.ceil((price[id] * MICRO * BALANCE.splicing.costPercent) / 100) * count;
  }
  return price;
}

export function spliceMs(state: PlayerState, troop: TroopId, into: TroopId): number {
  const speed = transformSpeedPercent(state);
  return spliceSteps(troop, into).reduce(
    (sum, step) =>
      sum + Math.floor((birthMsAt(state, step, speed) * BALANCE.splicing.timePercent) / 100),
    0,
  );
}

export function maxSpliced(
  state: PlayerState,
  troop: TroopId,
  into: TroopId,
  percent: number = BALANCE.splicing.maxSpendPercent,
): number {
  const price = spliceCost(troop, into, 1);
  const paid = RESOURCE_IDS.filter((id) => price[id] > 0).map((id) =>
    Math.floor((state.resources[id] * percent) / (100 * price[id])),
  );
  return paid.length === 0 ? 0 : Math.max(0, Math.min(freeTroops(state)[troop], ...paid));
}

export function spliceRefusal(
  state: PlayerState,
  troop: TroopId,
  into: TroopId,
  count: number,
): OrderErrorCode | null {
  if (!organelleOpen(state, "spliceosome")) return "locked";
  if (state.organelles.spliceosome === 0) return "notBuilt";
  if (spliceSteps(troop, into).length === 0) return "wrongTroop";
  if (!rankAcquired(state, into)) return "needsResearch";
  if (freeTroops(state)[troop] < count) return "noTroops";
  if (spliceLots(state).length > BALANCE.splicing.queueSize) return "busy";
  const cost = spliceCost(troop, into, count);
  return RESOURCE_IDS.some((id) => state.resources[id] < cost[id]) ? "insufficient" : null;
}

function endOfGroup(state: PlayerState, lot: SpliceLot, at: number): number {
  return at + groupOf(lot) * spliceMs(state, lot.troop, lot.into);
}

function added(
  state: PlayerState,
  lot: Pick<SpliceLot, "troop" | "into" | "count" | "price">,
): PlayerState {
  const { troop, count } = lot;
  const entry: SpliceLot = { ...lot, remaining: count, at: state.now };
  const troops = { ...state.troops, [troop]: state.troops[troop] - count };
  const lots = [...spliceLots(state), entry];
  const nextAt = state.splicing?.nextAt ?? endOfGroup(state, entry, state.now);
  return { ...state, troops, splicing: { nextAt, lots } };
}

export function transformTroop(
  state: PlayerState,
  troop: TroopId,
  into: TroopId,
  count: number,
): Step | { readonly error: OrderErrorCode } {
  const refusal = spliceRefusal(state, troop, into, count);
  if (refusal !== null) return { error: refusal };
  const paid = spliceCost(troop, into, count);
  const resources = { ...state.resources };
  for (const id of RESOURCE_IDS) resources[id] -= paid[id];
  const price = spliceCost(troop, into, 1);
  return { state: added({ ...state, resources }, { troop, into, count, price }), events: [] };
}

export function spliceDue(state: PlayerState): number {
  return state.splicing?.nextAt ?? Number.POSITIVE_INFINITY;
}

export function spliced(ready: PlayerState, at: number): Step {
  const { splicing } = ready;
  const [lot, ...waiting] = spliceLots(ready);
  if (splicing === null || lot === undefined) return { state: ready, events: [] };
  const { troop, into } = lot;
  const count = groupOf(lot);
  const left = { ...lot, remaining: lot.remaining - count };
  const lots = left.remaining > 0 ? [left, ...waiting] : waiting;
  const [next] = lots;
  const troops = { ...ready.troops, [into]: ready.troops[into] + count };
  return {
    state: {
      ...ready,
      troops,
      splicing: next === undefined ? null : { nextAt: endOfGroup(ready, next, at), lots },
    },
    events: [{ type: "troopSpliced", at, troop, into, count }],
  };
}

function struckSince(state: PlayerState, at: number): boolean {
  return state.reports.some(
    (report) => (report.kind === "defense" || report.kind === "leviathan") && report.at >= at,
  );
}

export function refundPercent(state: PlayerState, lot: SpliceLot): number {
  const fresh = state.now <= lot.at + UNDO.seconds * 1000 && !struckSince(state, lot.at);
  return fresh ? 100 : BALANCE.splicing.refundPercent;
}

export function cancelSplicing(state: PlayerState): Step | { readonly error: OrderErrorCode } {
  const last = spliceLots(state).at(-1);
  if (last === undefined) return { error: "nothingToUndo" };
  const { troop, remaining } = last;
  const back = withdrawLast(state, remaining, refundPercent(state, last));
  const troops = { ...back.troops, [troop]: back.troops[troop] + remaining };
  return { state: { ...back, troops }, events: [] };
}

export interface SpliceBatch {
  readonly troop: TroopId;
  readonly into: TroopId;
  readonly count: number;
  readonly remaining: number;
  readonly endsAt: number;
  readonly refund: Price;
}

export function spliceSchedule(state: PlayerState): readonly SpliceBatch[] {
  const { splicing } = state;
  if (splicing === null) return [];
  let endsAt = splicing.nextAt;
  return splicing.lots.map((lot, index) => {
    const { troop, into, count, remaining } = lot;
    const waiting = index === 0 ? remaining - groupOf(lot) : remaining;
    endsAt += waiting * spliceMs(state, troop, into);
    const refund = priceShare(lot, remaining, refundPercent(state, lot));
    return { troop, into, count, remaining, endsAt, refund };
  });
}

export interface SpliceOffer {
  readonly cost: Price;
  readonly durationMs: number;
  readonly upkeep: BirthUpkeep;
  readonly refusal: OrderErrorCode | null;
}

export function spliceOffer(
  state: PlayerState,
  troop: TroopId,
  into: TroopId,
  count: number,
): SpliceOffer {
  const sent = Math.min(count, freeTroops(state)[troop]);
  const troops = { ...state.troops, [troop]: state.troops[troop] - sent };
  return {
    cost: spliceCost(troop, into, count),
    durationMs: count * spliceMs(state, troop, into),
    upkeep: birthUpkeep({ ...state, troops }, into, sent),
    refusal: spliceRefusal(state, troop, into, count),
  };
}
