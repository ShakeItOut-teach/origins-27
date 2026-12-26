import { BALANCE, RESOURCE_IDS, TRAIN_COUNT_MAX, TROOP_IDS } from "@o27/data";
import type { ResourceId } from "@o27/data";
import { isCount, isRecord } from "./save-guards";
import { spliceSteps } from "./splice-steps";
import type { PlayerState, SpliceLot, Splicing } from "./types";

const FIRST_VERSION = 42;

function writePrice(price: SpliceLot["price"]): Record<ResourceId, number> {
  return { sugar: price.sugar, bricks: price.bricks, proteins: price.proteins };
}

export function writeSplicing(state: PlayerState): { splicing?: Splicing } {
  if (state.splicing === null) return {};
  const lots = state.splicing.lots.map((lot) => ({
    troop: lot.troop,
    into: lot.into,
    count: lot.count,
    remaining: lot.remaining,
    at: lot.at,
    price: writePrice(lot.price),
  }));
  return { splicing: { nextAt: state.splicing.nextAt, lots } };
}

function invalid(): TypeError {
  return new TypeError("sauvegarde invalide : transformations");
}

function readPrice(value: unknown): Record<ResourceId, number> {
  if (!isRecord(value)) throw invalid();
  const [sugar, bricks, proteins] = RESOURCE_IDS.map((id) => value[id]);
  if (!isCount(sugar) || !isCount(bricks) || !isCount(proteins)) throw invalid();
  return { sugar, bricks, proteins };
}

function readLot(value: unknown): SpliceLot {
  if (!isRecord(value)) throw invalid();
  const troop = TROOP_IDS.find((id) => id === value.troop);
  const into = TROOP_IDS.find((id) => id === value.into);
  if (troop === undefined || into === undefined || spliceSteps(troop, into).length === 0) {
    throw invalid();
  }
  const { count, remaining, at } = value;
  if (!isCount(count) || !isCount(remaining) || !isCount(at)) throw invalid();
  if (remaining < 1 || remaining > count || count > TRAIN_COUNT_MAX) throw invalid();
  return { troop, into, count, remaining, at, price: readPrice(value.price) };
}

export function readSplicing(raw: Readonly<Record<string, unknown>>): Splicing | null {
  const known = typeof raw.version === "number" && raw.version >= FIRST_VERSION;
  if (!known || raw.splicing === undefined || raw.splicing === null) return null;
  const value: unknown = raw.splicing;
  if (!isRecord(value) || !isCount(value.nextAt) || !Array.isArray(value.lots)) throw invalid();
  const { lots } = value;
  if (lots.length < 1 || lots.length > BALANCE.splicing.queueSize + 1) throw invalid();
  return { nextAt: value.nextAt, lots: lots.map(readLot) };
}
