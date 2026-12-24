import { HEROES, HERO_IDS, HERO_RARITIES } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  createPlayer,
  heroCellsNeeded,
  heroPercent,
  heroPower,
  heroSlotBonus,
  newHeroes,
  openHeroChests,
} from "./index";
import { chestChances, chestsToLegendary } from "./hero-page";

const T0 = 1_800_000_000_000;
const OWN = { level: 1, stars: 0, experience: 0 };
const MILLION = 1_000_000;

describe("les chances d'un coffre ordinaire", () => {
  it("la vraie moyenne par coffre, garantis compris (ADR 0175)", () => {
    const by = new Map(chestChances().map((chance) => [chance.rarity, chance]));
    const whole = HERO_RARITIES.map((rarity) => Math.round(by.get(rarity)?.wholePpm ?? 0));
    expect(whole).toEqual([9600, 14936, 5964, 1977, 16098, 4020]);
    const natural = HERO_RARITIES.reduce((sum, one) => sum + HEROES.rarities[one].heroPpm, 0);
    const cells = ((MILLION - natural) * 48) / 50;
    expect(by.get("mythic")?.cellsPpm).toBeCloseTo((cells * 5) / 100, 6);
    expect(by.get("common")?.cellsPpm).toBeCloseTo((cells * 34) / 100, 6);
  });

  it("les chances écrites sont celles des vrais tirages, garantis compris", () => {
    const { every } = HEROES.legendaryGuaranteed;
    const players = 4000;
    const found = new Map(HERO_RARITIES.map((rarity) => [rarity, { whole: 0, cells: 0 }]));
    for (let seed = 1; seed <= players; seed++) {
      const born = createPlayer(seed * 7919, T0, T0, { worldSeed: 27, slot: 4 });
      const opened = HEROES.arrivalChests;
      const heroes = { ...born.heroes, arrival: 0, opened, chests: every };
      let state = { ...born, heroes };
      while (state.heroes.chests > 0) {
        const step = openHeroChests(state, HEROES.openAtOnce);
        if ("error" in step) throw new Error("ouverture attendue");
        for (const event of step.events) {
          if (event.type !== "heroChestOpened") continue;
          const count = found.get(HEROES.heroes[event.hero].rarity);
          if (count !== undefined) count[event.cells === 0 ? "whole" : "cells"] += 1;
        }
        state = step.state;
      }
    }
    const chests = players * every;
    for (const { rarity, wholePpm, cellsPpm } of chestChances()) {
      const seen = found.get(rarity);
      for (const [ppm, count] of [
        [wholePpm, seen?.whole],
        [cellsPpm, seen?.cells],
      ] as const) {
        const share = ppm / MILLION;
        const spread = Math.sqrt((share * (1 - share)) / chests);
        const gap = Math.abs((count ?? 0) / chests - share);
        expect(gap, `${rarity} : ${String(count)} sur ${String(chests)}`).toBeLessThan(4 * spread);
      }
    }
  });

  it("toutes les chances font un coffre entier, dans l'ordre des raretés", () => {
    const chances = chestChances();
    expect(chances.map((chance) => chance.rarity)).toEqual([...HERO_RARITIES]);
    const total = chances.reduce((sum, chance) => sum + chance.wholePpm + chance.cellsPpm, 0);
    expect(total).toBeCloseTo(MILLION, 6);
  });
});

describe("le garanti et les cellules", () => {
  it("le Légendaire garanti tous les 50 : 50 après l’arrivée, 1 juste avant, puis 50 de nouveau", () => {
    const { every } = HEROES.legendaryGuaranteed;
    const arrival = HEROES.arrivalChests;
    // Les coffres d’arrivée ne comptent pas : à la naissance, ils passent d’abord.
    expect(chestsToLegendary(newHeroes())).toBe(arrival + every);
    const ordinary = (opened: number) => ({ ...newHeroes(), arrival: 0, chests: 0, opened });
    expect(chestsToLegendary(ordinary(arrival))).toBe(every);
    expect(chestsToLegendary(ordinary(arrival + every - 1))).toBe(1);
    expect(chestsToLegendary(ordinary(arrival + every))).toBe(every);
    expect(chestsToLegendary(ordinary(arrival + 3 * every - 1))).toBe(1);
    const state = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
    const step = openHeroChests(state, 4);
    if ("error" in step) throw new Error("ouverture attendue");
    expect(chestsToLegendary(step.state.heroes)).toBe(arrival - 4 + every);
  });

  it("les cellules à réunir : 100 pour un Légendaire, 500 pour le Mythique", () => {
    expect(heroCellsNeeded("heros-liopleurodon")).toBe(100);
    expect(heroCellsNeeded("heros-megalodon")).toBe(500);
    for (const hero of HERO_IDS) {
      expect(heroCellsNeeded(hero)).toBe(HEROES.rarities[HEROES.heroes[hero].rarity].cells);
    }
  });
});

describe("le bonus à une place", () => {
  it("le bonus d'une place est celui que le combat lit", () => {
    const state = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
    const owned = { "heros-limule": OWN, "heros-archelon": { level: 6, stars: 2, experience: 9 } };
    const placed = {
      ...state,
      heroes: { ...newHeroes(), owned, offense: "heros-limule", defense: "heros-archelon" },
    } as const;
    const attack = heroSlotBonus("heros-limule", OWN, "offense");
    const guard = heroSlotBonus("heros-archelon", owned["heros-archelon"], "defense");
    expect(attack).toEqual({
      stat: "attack",
      percent: Math.trunc(heroPower("heros-limule", OWN) / 10),
    });
    expect(guard.stat).toBe("defense");
    expect(heroPercent(placed, "attack")).toBe(attack.percent);
    expect(heroPercent(placed, "defense")).toBe(guard.percent);
    // Un héros de mouvement raccourcit les trajets, à l'une ou l'autre place.
    const swift = heroSlotBonus("heros-ichtyosaure", OWN, "defense");
    expect(swift.stat).toBe("travelTime");
    expect(swift.percent).toBeLessThan(0);
  });
});
