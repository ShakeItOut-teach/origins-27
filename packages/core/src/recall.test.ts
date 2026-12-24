import { BALANCE } from "@o27/data";
import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  applyOrder,
  createPlayer,
  DAY_MS,
  partyOf,
  recalledAt,
  sortieArrival,
  visiblePlaces,
  visiblePrey,
} from "./index";
import type { PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 8 * DAY_MS;

function first<T>(list: readonly T[]): T {
  const [one] = list;
  if (one === undefined) throw new Error("un élément attendu");
  return one;
}

function ok(state: PlayerState, order: Order, now: number): PlayerState {
  const result = applyOrder(state, order, now);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}

const player = (): PlayerState => ({
  ...createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 }),
  tier: 9,
  energy: BALANCE.energy.max,
  troops: partyOf({ hunter: 30 }),
});

const HARVEST: Order = { type: "sendExpedition", place: first(visiblePlaces(27, 4)).id };
const HUNT: Order = {
  type: "sendHunt",
  prey: first(visiblePrey(27, 4)).id,
  party: partyOf({ hunter: 30 }),
};

function foundAfter(send: Order, stop: Order, part: number): number {
  const state = ok(player(), send, NOW);
  const { startedAt, returnsAt } = first(state.sorties);
  const now = Math.round(startedAt + part * (returnsAt - startedAt));
  const sortie = first(ok(state, stop, now).sorties);
  const planned = sortie.type === "expedition" ? sortie.plannedReturnsAt : undefined;
  return recalledAt(startedAt, sortie.returnsAt, planned) - now;
}

describe("l'heure d'un rappel", () => {
  it("l'heure d'un rappel se retrouve, à l'aller et au retour", () => {
    for (const part of [0.01, 0.2, 0.49, 0.5, 0.51, 0.75, 0.99]) {
      const gap = foundAfter(HARVEST, { type: "cancelExpedition" }, part);
      expect(Math.abs(gap), String(part)).toBeLessThanOrEqual(10);
    }
    for (const part of [0.01, 0.2, 0.4]) {
      const gap = foundAfter(HUNT, { type: "cancelHunt" }, part);
      expect(Math.abs(gap), String(part)).toBeLessThanOrEqual(10);
    }
  });

  it("une récolte rappelée avant la version 37 est comptée comme rappelée à l'aller", () => {
    const state = ok(player(), HARVEST, NOW);
    const { startedAt } = first(state.sorties);
    const now = startedAt + 10_000;
    const sortie = first(ok(state, { type: "cancelExpedition" }, now).sorties);
    expect(Math.abs(recalledAt(startedAt, sortie.returnsAt) - now)).toBeLessThanOrEqual(10);
    expect(sortieArrival(sortie)).toBe(sortieArrival(first(state.sorties)));
  });
});
