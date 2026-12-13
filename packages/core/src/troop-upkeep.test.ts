/**
 * Ce que mange une seule cellule fille, par heure (ADR 0096, décision 6) : la fiche d'une
 * cellule fille l'affiche. C'est la même règle que l'entretien de toute l'armée.
 */
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createPlayer, modifierPercent, partyOf, troopUpkeepPerHour, upkeepRate } from "./index";
import type { PlayerState } from "./index";

const T0 = 1_800_000_000_000;
const HOUR = 3_600_000;
const player = (dormancy = false): PlayerState => ({
  ...createPlayer(7, T0, T0),
  tier: 8,
  mutations: dormancy ? ["dormancy"] : [],
});

describe("l'entretien d'une cellule fille, par heure", () => {
  it("sans réduction : son entretien, tel que les données le donnent", () => {
    const hunter = BALANCE.troops.hunter.upkeep * BALANCE.troopUpkeep.milliPerSecond * HOUR;
    expect(modifierPercent(player(), "upkeep")).toBe(0);
    expect(troopUpkeepPerHour(player(), "hunter")).toBe(hunter);
  });

  it("une réduction d'entretien (la Dormance) la fait manger moins", () => {
    const state = player(true);
    const plain = troopUpkeepPerHour(player(), "hunter");
    expect(modifierPercent(state, "upkeep")).toBeLessThan(0);
    expect(troopUpkeepPerHour(state, "hunter")).toBe(
      Math.floor((plain * (100 + modifierPercent(state, "upkeep"))) / 100),
    );
    expect(troopUpkeepPerHour(state, "hunter")).toBeLessThan(plain);
  });

  it("dix cellules mangent ce que mange l'armée de dix, à l'arrondi près", () => {
    for (const dormancy of [false, true]) {
      const state = { ...player(dormancy), troops: partyOf({ toxic: 10 }) };
      const army = upkeepRate(state) * HOUR;
      expect(Math.abs(10 * troopUpkeepPerHour(state, "toxic") - army)).toBeLessThanOrEqual(
        10 * HOUR,
      );
      expect(troopUpkeepPerHour(state, "toxic")).toBeGreaterThan(0);
    }
  });
});
