import { UNLOCKS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { DAY_MS, createPlayer, evaluateTier, openTier, seasonCalendar, tierWait } from "./index";
import type { PlayerState } from "./index";

const TIERS = UNLOCKS.map(({ tier }) => tier).filter(Number.isInteger);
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
    for (const tier of TIERS.slice(4, -1))
      for (let day = 1; day <= 27; day += 1)
        for (const hunts of [0, 1]) {
          const state = player(day, hunts, tier);
          const { minDay, conditions } = tierWait(state, tier + 1);
          const opens = evaluateTier(state, state.now).state.tier > tier;
          expect(minDay === null && conditions.length === 0, `palier ${String(tier)}`).toBe(opens);
        }
  });
});

describe("le classement s'ouvre au jour 2, entre les rivaux et l'océan (ADR 0290)", () => {
  it.each([
    ["jour 1, les rivaux déjà ouverts : pas encore", player(1, 1, 5), 5],
    ["jour 2 : ouvert, sans changer le palier gardé", player(2, 1, 5), 5.5],
    ["jour 2, les rivaux pas encore ouverts : rien ne saute devant", player(2, 0, 4), 4],
    ["jour 3, l'océan : le palier de la partie", player(3, 1, 6), 6],
    ["fin de saison : le dernier palier", player(27, 1, 12), 12],
  ])("%s", (_, state, open) => {
    expect(openTier(state)).toBe(open);
  });

  it("à minuit pile, et la partie ne retient que des paliers entiers", () => {
    const state = player(1, 1, 5);
    const midnight = SEASON + DAY_MS;
    expect(openTier(state, midnight - 1)).toBe(5);
    expect(openTier(state, midnight)).toBe(5.5);
    expect(evaluateTier(state, midnight).state.tier).toBe(5);
    expect(evaluateTier(state, midnight + DAY_MS).state.tier).toBe(6);
  });

  it("le calendrier le range au jour 2, avant l'océan", () => {
    const [first, second] = seasonCalendar(player(2, 1, 5)).filter(({ kind }) => kind === "tier");
    expect(first).toMatchObject({ index: 5.5, day: 2, open: true });
    expect(second).toMatchObject({ index: 6, day: 3, open: false });
  });
});
