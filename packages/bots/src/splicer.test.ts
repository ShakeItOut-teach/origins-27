import { MICRO, applyOrder, createPlayer, partyOf, spliceOffer, spliceTop } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { plannedUpkeep, spliceOrders } from "./splicer";

const SEASON = 1_800_000_000_000;
const START = SEASON + 9 * 86_400_000;
const TEN = { sessionsPerDay: 10 };

function rich(troops: Parameters<typeof partyOf>[0], change: Partial<PlayerState> = {}) {
  const base = createPlayer(7, SEASON, START, { worldSeed: 27, slot: 4 });
  const state: PlayerState = {
    ...base,
    tier: 8,
    troopRank: 3,
    organelles: { ...base.organelles, nursery: 5, reticulum: 5, spliceosome: 5 },
    resources: { sugar: 9e6 * MICRO, bricks: 9e6 * MICRO, proteins: 9e6 * MICRO },
    troops: partyOf(troops),
    ...change,
  };
  return state;
}

const over = (state: PlayerState, food: number): number => plannedUpkeep(state) + food;

describe("le robot transforme ses vieilles cellules (ADR 0197, B-26)", () => {
  const state = rich({ hunter: 40, armored: 60, toxic: 90 });

  it("quand la nourriture limite l'armée : les plus anciennes, au plus haut niveau recherché", () => {
    const [order] = spliceOrders(state, TEN, over(state, 90_000));
    expect(order).toMatchObject({ type: "transformTroop", troop: "armored", into: "tardigrade" });
    if (order === undefined) throw new Error("ordre attendu");
    expect(applyOrder(state, order, START).ok).toBe(true);
  });

  it("jamais plus que la nourriture, ni que ce qui sera prêt à sa prochaine visite", () => {
    const milli = 3_600_000;
    for (const budget of [0, 2_000, 9_000, 500_000]) {
      for (const order of spliceOrders(state, TEN, over(state, budget))) {
        if (order.type !== "transformTroop") throw new Error("transformation attendue");
        const { troop, into, count } = order;
        const offer = spliceOffer(state, troop, into, count);
        expect(offer.refusal).toBeNull();
        expect(offer.upkeep.perHour / milli).toBeLessThanOrEqual(over(state, budget));
        expect(offer.durationMs).toBeLessThanOrEqual((16 * milli) / TEN.sessionsPerDay);
      }
    }
    expect(spliceOrders(state, TEN, over(state, 0))).toEqual([]);
  });

  it("quand les réserves limitent, il fait naître : rien à transformer", () => {
    const poor = { ...state, resources: { ...state.resources, proteins: 20 * MICRO } };
    expect(spliceOrders(poor, TEN, over(poor, 90_000))).toEqual([]);
  });

  it("sans le bâtiment, un lot en cours, ou toutes au plus haut niveau : rien", () => {
    const budget = over(state, 90_000);
    const none = { ...state, organelles: { ...state.organelles, spliceosome: 0 } };
    expect(spliceOrders(none, TEN, budget)).toEqual([]);
    const [order] = spliceOrders(state, TEN, budget);
    if (order === undefined) throw new Error("ordre attendu");
    const sent = applyOrder(state, order, START);
    if (!sent.ok) throw new Error(sent.error);
    expect(spliceOrders(sent.state, TEN, budget)).toEqual([]);
    const top = rich({ rotifer: 50 });
    expect(spliceTop(top, "rotifer")).toBeNull();
    expect(spliceOrders(top, TEN, over(top, 90_000))).toEqual([]);
  });

  it("il garde ses Porteuses : elles rapportent le butin", () => {
    const porters = rich({ carrier: 50 });
    expect(spliceTop(porters, "carrier")).not.toBeNull();
    expect(spliceOrders(porters, TEN, over(porters, 90_000))).toEqual([]);
  });
});
