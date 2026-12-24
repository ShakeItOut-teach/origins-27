import { describe, expect, it } from "vitest";
import {
  MAP_MEMORY_DEFAULT,
  MAP_MEMORY_KEY,
  mapMoment,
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
    for (const text of ["{pas du json", "[1,2]", '{"zone":-1,"world":"oui"}']) {
      expect(readMapMemory(shelf({ [MAP_MEMORY_KEY]: text }))).toEqual(MAP_MEMORY_DEFAULT);
    }
    expect(readMapMemory(shelf({ [MAP_MEMORY_KEY]: '{"zone":2}' }))).toEqual({
      ...MAP_MEMORY_DEFAULT,
      zone: 2,
    });
  });

  it("une vue retenue par une version d'essai ne gêne pas", () => {
    const text = '{"zone":0,"world":true,"far":false}';
    expect(readMapMemory(shelf({ [MAP_MEMORY_KEY]: text }))).toEqual({ zone: 0, world: true });
  });

  it("écrite puis relue, elle est la même", () => {
    const store = shelf();
    const memory = { zone: 1, world: true };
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
