import { UNLOCKS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { DAY_MS, createPlayer, evaluateTier, tierWait } from "./index";
import type { PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const HUNT = { counter: "huntsWon", atLeast: 1 };

function player(day: number, huntsWon: number, tier = 4): PlayerState {
  const now = SEASON + (day - 1) * DAY_MS;
  const base = createPlayer(7, SEASON, now, { worldSeed: 3, slot: 4 });
  return { ...base, tier, counters: { ...base.counters, huntsWon } };
}

describe("ce qui manque encore pour atteindre un palier (ADR 0200)", () => {
  it.each([
    ["jour 1 sans chasse", player(1, 0), 5, null, [HUNT]],
    ["jour 1, la chasse déjà gagnée", player(1, 1), 5, null, []],
    ["jour 5 sans chasse", player(5, 0), 5, null, [HUNT]],
    ["jour 5 sans chasse, vers le palier 9", player(5, 0), 9, 9, [HUNT]],
  ])("%s", (_, state, tier, minDay, conditions) => {
    expect(tierWait(state, tier)).toEqual({ minDay, conditions });
  });

  it("rien pour un palier déjà atteint, ni pour aucun palier", () => {
    for (const tier of [4, 0, -Infinity])
      expect(tierWait(player(1, 0), tier)).toEqual({ minDay: null, conditions: [] });
  });

  it("dit « rien ne manque » quand, et seulement quand, le palier suivant s'ouvre", () => {
    for (const { tier } of UNLOCKS.slice(4, -1))
      for (let day = 1; day <= 27; day += 1)
        for (const hunts of [0, 1]) {
          const state = player(day, hunts, tier);
          const { minDay, conditions } = tierWait(state, tier + 1);
          const opens = evaluateTier(state, state.now).state.tier > tier;
          expect(minDay === null && conditions.length === 0, `palier ${String(tier)}`).toBe(opens);
        }
  });
});
