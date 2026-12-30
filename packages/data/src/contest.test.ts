import { describe, expect, it } from "vitest";
import { BALANCE, SEASON_DAYS } from "./index";
import { CONTEST, ContestSchema } from "./contest";
import { UNLOCKS } from "./unlocks";

const passes = (change: object) => ContestSchema.safeParse({ ...CONTEST, ...change }).success;
const accepts = (change: object) => passes({ prizes: { ...CONTEST.prizes, ...change } });
const calendar = (change: object) => passes({ calendar: { ...CONTEST.calendar, ...change } });
const former = CONTEST.earlier[0]?.former.prizes;
const band = (toRank: number, boosts: number, productionHours: number, proteins: number) => ({
  ...{ toRank, boosts, productionHours, proteins },
});

describe("la récompense du concours (ADR 0259)", () => {
  it("dix coffres au premier, puis huit, jusqu'à un au neuvième", () => {
    expect(BALANCE.contest).toEqual(CONTEST);
    for (const prizes of [CONTEST.prizes, former])
      expect(prizes?.topChests).toEqual([10, 8, 7, 6, 5, 4, 3, 2, 1]);
  });

  it("le concours commencé avant les trois jours garde ses récompenses", () => {
    expect(
      former?.rewards.map(({ toRank, boosts, productionHours, proteins }) => [
        ...[toRank, boosts, productionHours, proteins],
      ]),
    ).toEqual([
      [1, 10, 8, 300],
      [3, 6, 7, 200],
      [10, 4, 6, 120],
      [25, 2, 4, 60],
      [50, 1, 2, 30],
    ]);
    expect(CONTEST.prizes.rewards.map(({ toRank }) => toRank)).toEqual([1, 3, 10, 25, 50]);
  });

  it("un concours de trois jours donne 5, 4, 4, 3 et 2 heures de production (ADR 0271)", () => {
    expect(
      CONTEST.prizes.rewards.map(({ toRank, boosts, productionHours, proteins }) => [
        ...[toRank, boosts, productionHours, proteins],
      ]),
    ).toEqual([
      [1, 4, 5, 110],
      [3, 2, 4, 75],
      [10, 2, 4, 45],
      [25, 1, 3, 20],
      [50, 1, 2, 10],
    ]);
  });

  it("un meilleur rang ne reçoit jamais moins d'heures de production", () => {
    for (const prizes of [CONTEST.prizes, former]) {
      const hours = prizes?.rewards.map(({ productionHours }) => productionHours) ?? [];
      expect(hours).toEqual([...hours].sort((one, other) => other - one));
      expect(hours.at(-1)).toBeGreaterThan(0);
    }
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

describe("le calendrier des concours (ADR 0271)", () => {
  it("chaque concours a son thème, et finit avant la fermeture de la saison", () => {
    for (const { openings, themes, restFrom } of [CONTEST.calendar, ...CONTEST.earlier]) {
      expect(themes).toHaveLength(openings.length);
      expect(restFrom).toBeLessThanOrEqual(SEASON_DAYS);
    }
  });

  it("un concours est déjà en cours quand la page s'ouvre, sinon elle dirait la saison finie", () => {
    const opening = UNLOCKS.find(({ ui }) => ui.includes("contest"));
    expect(opening?.tier).toBe(CONTEST.tier);
    for (const { openings } of [CONTEST.calendar, ...CONTEST.earlier])
      expect(openings[0]).toBeLessThanOrEqual(opening?.minDay ?? 0);
  });

  it("refuse un thème en trop, des jours en désordre, ou un concours fini avec la saison", () => {
    expect(calendar({})).toBe(true);
    expect(calendar({ themes: ["loot"] })).toBe(false);
    expect(calendar({ openings: [3, 9, 6, 12, 15, 18, 21, 24] })).toBe(false);
    expect(calendar({ restFrom: 24 })).toBe(false);
    expect(calendar({ restFrom: SEASON_DAYS + 1 })).toBe(false);
  });

  it("la grille de repli, si la sortie passe le 1er janvier, ne change qu'une donnée", () => {
    const fallback = {
      ...CONTEST.earlier[0],
      openings: [1, 8, 14, 17, 20, 23],
      themes: ["power", "troops", "loot", "power", "troops", "loot"],
      loot: Object.entries({ 1: 0, 4: 300, 9: 2000, 13: 5000, 19: 75_000, 27: 225_000 }).map(
        ([day, loot]) => [Number(day), loot],
      ),
    };
    expect(passes({ earlier: [fallback] })).toBe(true);
  });
});
