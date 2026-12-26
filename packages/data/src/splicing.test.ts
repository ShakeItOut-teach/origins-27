import { describe, expect, it } from "vitest";
import {
  BALANCE,
  BalanceSchema,
  OrderSchema,
  TRAIN_COUNT_MAX,
  TROOP_IDS,
  TROOP_NEXT,
  elementTier,
} from ".";
import type { TroopId } from ".";
import { PATH_TROOP_STATS } from "./path-troops";

const lineOf = (troop: TroopId): TroopId[] => {
  const next = TROOP_NEXT[troop];
  return next === undefined ? [troop] : [troop, ...lineOf(next)];
};

describe("le Spliceosome (ADR 0197)", () => {
  it("il suit la première recherche, au prix et au temps du Réticulum", () => {
    const { effect, troopRank, ...price } = BALANCE.organelles.spliceosome;
    expect({ ...BALANCE.organelles.reticulum, effect: null }).toEqual({ ...price, effect: null });
    expect(troopRank).toBe(BALANCE.troopRanks[0]?.rank);
    expect(price.tier).toBe(elementTier("rank2Troops"));
    expect(effect).toEqual({ kind: "transformSpeed", percentPerLevel: 25 });
  });

  it("chaque troupe a au plus une suite : quatre lignées, jusqu'au rang 5", () => {
    expect(lineOf("hunter")).toEqual(["hunter", "toxic", "rotifer", "chaetognath", "eurypterid"]);
    expect(lineOf("armored")).toEqual([
      "armored",
      "guardian",
      "tardigrade",
      "ostracod",
      "trilobite",
    ]);
    expect(lineOf("swift")).toEqual(["swift", "scout", "copepod", "krill", "conodont"]);
    expect(lineOf("carrier")).toEqual(["carrier", "salp", "larvacean", "nautiloid"]);
    const reached = Object.values(TROOP_NEXT);
    expect(new Set(reached).size).toBe(reached.length);
    for (const id of TROOP_IDS) {
      const last = BALANCE.troops[id].rank === 5 || id in PATH_TROOP_STATS;
      expect(TROOP_NEXT[id] === undefined, id).toBe(last);
    }
  });

  it("le schéma refuse une suite qui sauterait un rang ou mangerait moins", () => {
    const accepted = (change: object): boolean =>
      BalanceSchema.safeParse({
        ...BALANCE,
        troops: { ...BALANCE.troops, toxic: { ...BALANCE.troops.toxic, ...change } },
      }).success;
    expect(accepted({})).toBe(true);
    expect(accepted({ rank: 3 })).toBe(false);
    expect(accepted({ upkeep: 4 })).toBe(false);
  });

  it("dix pour cent de moins, trois fois plus long, la moitié rendue, un lot et cinq qui attendent", () => {
    expect(BALANCE.splicing).toMatchObject({
      costPercent: 90,
      timePercent: 300,
      refundPercent: 50,
      queueSize: 5,
    });
    expect(BALANCE.splicing.queueSize).toBe(BALANCE.training.queueSize);
  });

  it("l'ordre nomme la troupe, son arrivée et un nombre entier, rien de plus", () => {
    const order = { type: "transformTroop", troop: "hunter", into: "toxic", count: 3 };
    const accepted = (change: object): boolean =>
      OrderSchema.safeParse({ ...order, ...change }).success;
    expect(accepted({})).toBe(true);
    expect(accepted({ count: TRAIN_COUNT_MAX })).toBe(true);
    for (const count of [0, -1, 1.5, "3", null, TRAIN_COUNT_MAX + 1, Number.NaN]) {
      expect(accepted({ count }), String(count)).toBe(false);
    }
    expect(accepted({ into: "wolf" })).toBe(false);
    expect(accepted({ into: undefined })).toBe(false);
    expect(accepted({ price: 0 })).toBe(false);
    expect(OrderSchema.safeParse({ type: "undoStart", target: "splicing" }).success).toBe(true);
  });
});
