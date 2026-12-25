import { RESOURCE_IDS, TROOP_IDS } from "@o27/data";
import type { Order, ResourceId, TroopId } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  advance,
  applyOrder,
  deserializeState,
  lockedIn,
  serializeState,
  spliceNext,
  spliceSchedule,
  spliceTop,
  partySize,
} from "./index";
import type { GameEvent, PlayerState } from "./index";
import { CANCEL, START, splice, splicer } from "./splicing.fixture";

const SORTS = ["hunter", "toxic", "armored", "swift", "carrier"] as const;

type Gesture =
  | {
      readonly kind: "splice";
      readonly troop: TroopId;
      readonly far: boolean;
      readonly count: number;
    }
  | { readonly kind: "train"; readonly troop: TroopId; readonly count: number }
  | { readonly kind: "cancel" }
  | { readonly kind: "wait"; readonly ms: number }
  | { readonly kind: "fast" };

const gesture: fc.Arbitrary<Gesture> = fc.oneof(
  fc.record({
    kind: fc.constant("splice" as const),
    troop: fc.constantFrom(...SORTS),
    far: fc.boolean(),
    count: fc.integer({ min: 1, max: 60 }),
  }),
  fc.record({
    kind: fc.constant("train" as const),
    troop: fc.constantFrom("hunter" as const, "swift" as const),
    count: fc.integer({ min: 1, max: 30 }),
  }),
  fc.constant({ kind: "cancel" as const }),
  fc.record({ kind: fc.constant("wait" as const), ms: fc.integer({ min: 0, max: 7_200_000 }) }),
  fc.constant({ kind: "fast" as const }),
);

function orderOf(state: PlayerState, gesture: Gesture): Order | null {
  if (gesture.kind === "cancel") return CANCEL;
  if (gesture.kind === "train") {
    return { type: "trainTroop", troop: gesture.troop, count: gesture.count };
  }
  if (gesture.kind !== "splice") return null;
  const { troop, far, count } = gesture;
  const into = far ? spliceTop(state, troop) : spliceNext(state, troop);
  return into === null ? null : { type: "transformTroop", troop, into, count };
}

function counted(events: readonly GameEvent[], type: "troopBorn" | "troopsStarved"): number {
  return events.reduce((sum, event) => sum + (event.type === type ? (event.count ?? 1) : 0), 0);
}

const cells = (state: PlayerState): number =>
  partySize(state.troops) + TROOP_IDS.reduce((sum, id) => sum + lockedIn(state, id), 0);

const START_CELLS = { hunter: 60, toxic: 25, armored: 30, swift: 10, carrier: 8 };

describe("rien ne se crée ni ne se perd, quel que soit l'ordre des gestes (ADR 0197)", () => {
  it("les cellules : libres, enfermées, nées et mortes de faim tombent toujours juste", () => {
    fc.assert(
      fc.property(fc.array(gesture, { maxLength: 25 }), (gestures) => {
        let state = splicer(START_CELLS);
        let expected = cells(state);
        for (const one of gestures) {
          if (one.kind === "fast") {
            state = {
              ...state,
              organelles: { ...state.organelles, mitochondrion: 0 },
              resources: { ...state.resources, sugar: 0 },
            };
          }
          const order = orderOf(state, one);
          if (order !== null) {
            const result = applyOrder(state, order, state.now);
            if (result.ok) {
              state = result.state;
              expected += counted(result.events, "troopBorn");
            }
          }
          if (one.kind === "wait") {
            const step = advance(state, state.now + one.ms);
            state = step.state;
            expected += counted(step.events, "troopBorn") - counted(step.events, "troopsStarved");
          }
          expect(cells(state)).toBe(expected);
          for (const id of TROOP_IDS) expect(state.troops[id]).toBeGreaterThanOrEqual(0);
          for (const id of RESOURCE_IDS) expect(state.resources[id]).toBeGreaterThanOrEqual(0);
          expect(state.splicing?.lots.every((lot) => lot.remaining > 0) ?? true).toBe(true);
          expect(deserializeState(serializeState(state))).toEqual(state);
        }
      }),
      { numRuns: 150 },
    );
  });

  it("les réserves : annuler rend le prix annoncé, jamais plus que ce qui a été payé", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 60 }),
        fc.boolean(),
        fc.integer({ min: 0, max: 14_400_000 }),
        (count, far, ms) => {
          const start = splicer(START_CELLS);
          const sent = splice(start, "hunter", far ? "rotifer" : "toxic", count);
          const later = advance(sent, START + ms).state;
          const [lot] = spliceSchedule(later);
          if (lot === undefined) return;
          const result = applyOrder(later, CANCEL, later.now);
          if (!result.ok) throw new Error(result.error);
          const back = (id: ResourceId): number => result.state.resources[id] - later.resources[id];
          for (const id of RESOURCE_IDS) {
            const paid = ((start.resources[id] - sent.resources[id]) * lot.remaining) / count;
            expect(back(id)).toBeCloseTo(lot.refund[id], 3);
            expect(lot.refund[id]).toBeLessThanOrEqual(ms <= 60_000 ? paid : paid / 2);
          }
          expect(lockedIn(later, "hunter")).toBe(lot.remaining);
        },
      ),
    );
  });

  it("naissances et transformations mêlées : en une fois ou en plusieurs, la même partie", () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 40_000_000 }), { minLength: 1, maxLength: 12 }),
        fc.integer({ min: 1, max: 50 }),
        fc.constantFrom<number[]>(5, 0),
        (steps, count, mitochondrion) => {
          const base = splice(splicer(START_CELLS), "hunter", "rotifer", count);
          const two = splice(base, "armored", "guardian", 25);
          const order = { type: "trainTroop", troop: "swift", count: 90 } as const;
          const result = applyOrder(two, order, START);
          if (!result.ok) throw new Error(result.error);
          const state: PlayerState = {
            ...result.state,
            organelles: { ...result.state.organelles, mitochondrion },
          };
          const now = START + steps.reduce((sum, ms) => sum + ms, 0);
          const once = advance(state, now).state;
          let many = state;
          for (const ms of steps) many = advance(many, many.now + ms).state;
          expect(many.troops).toEqual(once.troops);
          expect(many.splicing).toEqual(once.splicing);
          expect(many.training).toEqual(once.training);
          for (const id of RESOURCE_IDS) {
            expect(Math.abs(many.resources[id] - once.resources[id])).toBeLessThan(10);
          }
        },
      ),
      { numRuns: 60 },
    );
  });
});
