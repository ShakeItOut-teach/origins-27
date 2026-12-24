import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  advance,
  birthUpkeep,
  capacity,
  createPlayer,
  crisisPercent,
  crisisRate,
  isFull,
  netRate,
  energyIn,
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

  it("le temps avant d'avoir assez d'énergie : la prochaine, puis les suivantes", () => {
    const regen = BALANCE.energy.regenSeconds * 1000;
    const empty = { ...state, energy: 0, energyAt: T0, now: T0 };
    expect(energyIn(empty, 3)).toBe(3 * regen);
    expect(energyIn({ ...empty, now: T0 + 1000 }, 1)).toBe(regen - 1000);
    const later = T0 + energyIn(empty, 3);
    expect(advance(empty, later).state.energy).toBe(3);
    expect(advance(empty, later - 1).state.energy).toBe(2);
  });
});

describe("ce que des naissances coûtent à nourrir, vu avant de les lancer (ADR 0103)", () => {
  // Une cellule qui produit du sucre : la mitochondrie au niveau 3.
  const born = createPlayer(7, T0, T0);
  const state = { ...born, organelles: { ...born.organelles, mitochondrion: 3 } };
  const made = crisisRate(state, productionRate(state, "sugar"));

  it("l'entretien par heure : 32,4 sucre pour un chasseur, 64,8 pour deux, rien sans naissance", () => {
    expect(birthUpkeep(state, "hunter", 1).perHour).toBe(32_400_000);
    expect(birthUpkeep(state, "hunter", 2).perHour).toBe(64_800_000);
    expect(birthUpkeep(state, null, 0)).toEqual({ perHour: 0, outruns: false });
  });

  it("une naissance que la production nourrit encore ne déborde pas ; trop, si", () => {
    expect(birthUpkeep(state, "hunter", 1).outruns).toBe(false);
    const tooMany = Math.floor(made / BALANCE.troopUpkeep.milliPerSecond) + 1;
    expect(birthUpkeep(state, "hunter", tooMany).outruns).toBe(true);
  });

  it("le lot en cours et la file comptent : la même naissance déborde quand elles attendent", () => {
    const fit = Math.floor(made / BALANCE.troopUpkeep.milliPerSecond);
    expect(birthUpkeep(state, "hunter", 1).outruns).toBe(false);
    const waiting = {
      ...state,
      training: { troop: "hunter" as const, remaining: fit - 1, nextAt: T0 + 1000 },
      trainingQueue: [{ troop: "hunter" as const, count: 1, paid: state.resources }],
    };
    expect(birthUpkeep(waiting, "hunter", 1).outruns).toBe(true);
    expect(birthUpkeep(waiting, "hunter", 1).perHour).toBe((fit + 1) * 32_400_000);
    expect(birthUpkeep(waiting, null, 0).perHour).toBe(fit * 32_400_000);
  });

  it("pendant une crise de saison, la production qui compte est celle de la crise", () => {
    const rules = BALANCE.crisis;
    const inCrisis = { ...state, tier: rules.tier, now: T0 + (rules.day - 1) * DAY_MS + 1000 };
    const crisisMade = crisisRate(inCrisis, productionRate(inCrisis, "sugar"));
    expect(crisisMade).not.toBe(made);
    // Juste trop pour la plus faible des deux productions, assez pour l'autre : la réponse change.
    const most = Math.floor(Math.min(made, crisisMade) / BALANCE.troopUpkeep.milliPerSecond) + 1;
    expect(most * BALANCE.troopUpkeep.milliPerSecond).toBeLessThanOrEqual(
      Math.max(made, crisisMade),
    );
    expect(birthUpkeep(inCrisis, "hunter", most).outruns).toBe(crisisMade < made);
    expect(birthUpkeep(state, "hunter", most).outruns).toBe(made < crisisMade);
  });
});
