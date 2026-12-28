import { describe, expect, it } from "vitest";
import { BALANCE } from "./index";
import { LEAGUES, LEAGUE_REWARD, LeagueRewardSchema, LeaguesSchema } from "./league";

const reward = (change: object) => LeagueRewardSchema.safeParse({ ...LEAGUE_REWARD, ...change });

describe("les ligues et leur récompense (ADR 0250)", () => {
  it("deux heures de production, et cinq, quatre, trois, deux, un coffres aux cinq premiers", () => {
    expect(BALANCE.leagues).toEqual(LEAGUES);
    expect(BALANCE.leagueReward).toEqual(LEAGUE_REWARD);
    expect(LEAGUE_REWARD.productionHours).toBe(2);
    expect(LEAGUE_REWARD.topChests).toEqual([5, 4, 3, 2, 1]);
  });

  it("les protéines de chaque ligue n'ont pas changé", () => {
    expect(LEAGUES.map(({ proteins }) => proteins)).toEqual([30, 20, 15, 11, 8, 5]);
  });

  it("refuse une courbe qui redescend : une ligue plus haute serait moins payée", () => {
    expect(reward({}).success).toBe(true);
    const falling = [
      [0, 10],
      [5, 20],
      [9, 19],
    ];
    expect(reward({ sugarPerHour: falling }).success).toBe(false);
  });

  it("refuse des coffres qui montent avec le rang, ou un rang sans coffre", () => {
    expect(reward({ topChests: [3, 4] }).success).toBe(false);
    expect(reward({ topChests: [3, 0] }).success).toBe(false);
    expect(reward({ topChests: [] }).success).toBe(true);
  });

  it("refuse des ligues en désordre, incomplètes, ou mieux payées en protéines plus bas", () => {
    const row = (topPercent: number, proteins: number) => ({ topPercent, proteins });
    const accepts = (rows: object[]) => LeaguesSchema.safeParse(rows).success;
    expect(accepts([row(10, 9), row(100, 5)])).toBe(true);
    expect(accepts([row(10, 9), row(10, 5), row(100, 4)])).toBe(false);
    expect(accepts([row(10, 9), row(90, 5)])).toBe(false);
    expect(accepts([row(10, 5), row(100, 9)])).toBe(false);
  });
});
