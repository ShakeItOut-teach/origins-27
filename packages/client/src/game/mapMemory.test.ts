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

const GAME = 1234;
const at = (zone: number, seed = GAME) => ({ zone, seed });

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
    for (const text of ["{pas du json", "[1,2]", '{"zone":-1,"world":"oui","game":"hier"}']) {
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
      game: null,
    });
  });

  it("écrite puis relue, elle est la même", () => {
    const store = shelf();
    const memory = { zone: 1, world: true, game: 1234 };
    expect(saveMapMemory(store, memory)).toBe(true);
    expect(readMapMemory(store)).toEqual(memory);
  });
});

describe("les moments de la carte", () => {
  const seen = { ...MAP_MEMORY_DEFAULT, zone: 1, world: true };

  it("la toute première fois, rien n'est mis en scène", () => {
    expect(mapMoment(MAP_MEMORY_DEFAULT, at(1), true)).toBeNull();
  });

  it("l'océan qui s'ouvre, puis une remontée ; rien sans changement", () => {
    expect(mapMoment({ ...seen, world: false }, at(1), true)).toEqual({ type: "ocean" });
    expect(mapMoment(seen, at(2), true)).toEqual({ type: "ascent", from: 1, to: 2 });
    expect(mapMoment(seen, at(1), true)).toBeNull();
  });
});

describe("la carte retient la zone la plus haute de la partie (ADR 0243)", () => {
  const seen = { zone: 2, world: true, game: GAME };

  it("redescendre puis remonter ne rejoue pas la remontée ; aller plus haut, si", () => {
    const below = nextMapMemory(seen, at(1), true);
    expect(below).toEqual(seen);
    expect(mapMoment(below, at(2), true)).toBeNull();
    expect(mapMoment(below, at(3), true)).toEqual({ type: "ascent", from: 2, to: 3 });
  });

  it("une autre partie, de la même saison ou d'une autre, repart de la zone où elle vit", () => {
    const fresh = nextMapMemory(seen, at(0, 99), true);
    expect(fresh).toEqual({ zone: 0, world: true, game: 99 });
    expect(mapMoment(fresh, at(1, 99), true)).toEqual({ type: "ascent", from: 0, to: 1 });
  });

  it("une mémoire d'avant repart de la zone où l'on vit : la remontée suivante se fête", () => {
    const before = { zone: 2, world: true, game: null };
    const next = nextMapMemory(before, at(0), true);
    expect(next).toEqual({ zone: 0, world: true, game: GAME });
    expect(mapMoment(next, at(1), true)).toEqual({ type: "ascent", from: 0, to: 1 });
    expect(nextMapMemory(MAP_MEMORY_DEFAULT, at(1), true).zone).toBe(1);
  });

  it("une autre partie ouverte sur l'appareil ne fête ni l'océan ni une remontée", () => {
    for (const world of [false, true]) {
      const other = { zone: 0, world, game: 99 };
      expect(mapMoment(other, at(2), true)).toBeNull();
      const mine = nextMapMemory(other, at(2), true);
      expect(mine).toEqual(seen);
      expect(mapMoment(mine, at(3), true)).toEqual({ type: "ascent", from: 2, to: 3 });
    }
  });
});
