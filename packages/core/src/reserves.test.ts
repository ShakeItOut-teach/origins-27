import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  capacity,
  createPlayer,
  crisisPercent,
  crisisRate,
  isFull,
  netRate,
  nextEnergyIn,
  productionRate,
  upkeepRate,
} from "./index";

const T0 = 1_700_000_000_000;

describe("ce que les compteurs montrent d'une réserve", () => {
  const state = createPlayer(7, T0, T0);

  it("pleine à partir de sa capacité, pas avant", () => {
    const cap = capacity(state, "sugar");
    expect(isFull({ ...state, resources: { ...state.resources, sugar: cap - 1 } }, "sugar")).toBe(
      false,
    );
    expect(isFull({ ...state, resources: { ...state.resources, sugar: cap } }, "sugar")).toBe(true);
  });

  it("le gain net du sucre perd l'entretien des troupes ; les briques, non", () => {
    const fed = { ...state, troops: { ...state.troops, hunter: 50 } };
    const upkeep = upkeepRate(fed);
    expect(upkeep).toBeGreaterThan(0);
    expect(netRate(fed, "sugar")).toBe(netRate(state, "sugar") - upkeep);
    expect(netRate(fed, "bricks")).toBe(netRate(state, "bricks"));
  });

  it("pendant une crise, le gain net suit la crise", () => {
    const rules = BALANCE.crisis;
    const startsAt = T0 + (rules.day - 1) * DAY_MS;
    const grown = { ...state, organelles: { ...state.organelles, mitochondrion: 3 } };
    const inCrisis = { ...grown, tier: rules.tier, now: startsAt + 1000 };
    expect(crisisPercent(inCrisis)).not.toBe(0);
    const made = productionRate(inCrisis, "sugar");
    expect(made).toBeGreaterThan(0);
    expect(netRate(inCrisis, "sugar")).not.toBe(made);
    expect(netRate(inCrisis, "sugar")).toBe(crisisRate(inCrisis, made));
  });

  it("la prochaine énergie : le temps de recharge depuis la dernière", () => {
    const regen = BALANCE.energy.regenSeconds * 1000;
    expect(nextEnergyIn({ ...state, energyAt: T0, now: T0 })).toBe(regen);
    expect(nextEnergyIn({ ...state, energyAt: T0, now: T0 + 1000 })).toBe(regen - 1000);
  });
});
