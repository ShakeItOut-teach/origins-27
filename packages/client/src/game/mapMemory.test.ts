import { describe, expect, it } from "vitest";
import {
  MAP_MEMORY_DEFAULT,
  MAP_MEMORY_KEY,
  mapMoment,
  nextMapMemory,
  readMapMemory,
  saveMapMemory,
} from "./mapMemory";

function shelf(start: Record<string, string> = {}) {
  const items = new Map(Object.entries(start));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

describe("ce que la carte retient sur l'appareil (F-19)", () => {
  it("sa clé suit la forme o27.<nom>.v<n>", () => {
    expect(MAP_MEMORY_KEY).toMatch(/^o27\.[a-z]+\.v\d+$/);
  });

  it("absente, ou sans stockage : la valeur de départ", () => {
    expect(readMapMemory(shelf())).toEqual(MAP_MEMORY_DEFAULT);
    expect(readMapMemory(null)).toEqual(MAP_MEMORY_DEFAULT);
    expect(saveMapMemory(null, MAP_MEMORY_DEFAULT)).toBe(false);
  });

  it("abîmée ou d'une autre forme : la valeur de départ, champ par champ", () => {
    for (const text of ["{pas du json", "[1,2]", '{"zone":-1,"world":"oui","season":"hier"}']) {
      expect(readMapMemory(shelf({ [MAP_MEMORY_KEY]: text }))).toEqual(MAP_MEMORY_DEFAULT);
    }
    expect(readMapMemory(shelf({ [MAP_MEMORY_KEY]: '{"zone":2}' }))).toEqual({
      ...MAP_MEMORY_DEFAULT,
      zone: 2,
    });
  });

  it("une vue retenue par une version d'essai ne gêne pas", () => {
    const text = '{"zone":0,"world":true,"far":false}';
    expect(readMapMemory(shelf({ [MAP_MEMORY_KEY]: text }))).toEqual({
      zone: 0,
      world: true,
      season: null,
    });
  });

  it("écrite puis relue, elle est la même", () => {
    const store = shelf();
    const memory = { zone: 1, world: true, season: 1_800_000_000_000 };
    expect(saveMapMemory(store, memory)).toBe(true);
    expect(readMapMemory(store)).toEqual(memory);
  });
});

describe("les moments de la carte", () => {
  const seen = { ...MAP_MEMORY_DEFAULT, zone: 1, world: true };

  it("la toute première fois, rien n'est mis en scène", () => {
    expect(mapMoment(MAP_MEMORY_DEFAULT, 1, true)).toBeNull();
  });

  it("l'océan qui s'ouvre, puis une remontée ; rien sans changement", () => {
    expect(mapMoment({ ...seen, world: false }, 1, true)).toEqual({ type: "ocean" });
    expect(mapMoment(seen, 2, true)).toEqual({ type: "ascent", from: 1, to: 2 });
    expect(mapMoment(seen, 1, true)).toBeNull();
  });
});

describe("la carte retient la zone la plus haute de la saison (ADR 0243)", () => {
  const SEASON = 1_800_000_000_000;
  const at = (zone: number, seasonStart = SEASON) => ({ zone, seasonStart });
  const seen = { zone: 2, world: true, season: SEASON };

  it("redescendre puis remonter ne rejoue pas la remontée ; aller plus haut, si", () => {
    const below = nextMapMemory(seen, at(1), true);
    expect(below).toEqual(seen);
    expect(mapMoment(below, 2, true)).toBeNull();
    expect(mapMoment(below, 3, true)).toEqual({ type: "ascent", from: 2, to: 3 });
  });

  it("une saison neuve repart de la zone où l'on vit : sa première remontée se fête", () => {
    const fresh = nextMapMemory(seen, at(0, SEASON + 1), true);
    expect(fresh).toEqual({ zone: 0, world: true, season: SEASON + 1 });
    expect(mapMoment(fresh, 1, true)).toEqual({ type: "ascent", from: 0, to: 1 });
  });

  it("une mémoire d'avant, sans saison, est reprise telle quelle", () => {
    expect(nextMapMemory({ zone: 2, world: true, season: null }, at(1), true)).toEqual(seen);
    expect(nextMapMemory(MAP_MEMORY_DEFAULT, at(1), true).zone).toBe(1);
  });
});
