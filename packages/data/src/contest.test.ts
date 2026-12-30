import { describe, expect, it } from "vitest";
import { BALANCE } from "./index";
import { CONTEST, ContestSchema } from "./contest";

const accepts = (change: object) => ContestSchema.safeParse({ ...CONTEST, ...change }).success;
const band = (toRank: number, boosts: number, productionHours: number, proteins: number) => ({
  ...{ toRank, boosts, productionHours, proteins },
});

describe("la récompense du concours (ADR 0259)", () => {
  it("dix coffres au premier, puis huit, jusqu'à un au neuvième", () => {
    expect(BALANCE.contest).toEqual(CONTEST);
    expect(CONTEST.topChests).toEqual([10, 8, 7, 6, 5, 4, 3, 2, 1]);
  });

  it("les cinquante places, les accélérateurs et les protéines n'ont pas changé", () => {
    expect(
      CONTEST.rewards.map(({ toRank, boosts, proteins }) => [toRank, boosts, proteins]),
    ).toEqual([
      [1, 10, 300],
      [3, 6, 200],
      [10, 4, 120],
      [25, 2, 60],
      [50, 1, 30],
    ]);
  });

  it("un meilleur rang reçoit toujours plus d'heures de production", () => {
    const hours = CONTEST.rewards.map(({ productionHours }) => productionHours);
    expect(hours).toEqual([...new Set(hours)].sort((one, other) => other - one));
  });

  it("refuse un meilleur rang moins bien payé, ou des rangs en désordre", () => {
    expect(accepts({})).toBe(true);
    expect(accepts({ rewards: [band(3, 6, 7, 9), band(50, 1, 4, 3)] })).toBe(true);
    expect(accepts({ rewards: [band(3, 6, 4, 9), band(50, 1, 7, 3)] })).toBe(false);
    expect(accepts({ rewards: [band(3, 1, 7, 9), band(50, 6, 4, 3)] })).toBe(false);
    expect(accepts({ rewards: [band(3, 6, 7, 3), band(50, 1, 4, 9)] })).toBe(false);
    expect(accepts({ rewards: [band(60, 6, 7, 9), band(50, 1, 4, 3)] })).toBe(false);
    expect(accepts({ rewards: [band(50, 6, 7, 9), band(50, 1, 4, 3)] })).toBe(false);
    expect(accepts({ topChests: [3, 4] })).toBe(false);
  });

  it("refuse une place payée sans récompense, ou un coffre au-delà des places payées", () => {
    expect(accepts({ rewards: [band(49, 1, 4, 3)] })).toBe(false);
    expect(accepts({ rewards: [] })).toBe(false);
    expect(accepts({ topChests: [3, 0] })).toBe(false);
    expect(accepts({ topChests: Array.from({ length: 51 }, () => 1) })).toBe(false);
  });
});
