import { describe, expect, it } from "vitest";
import {
  CUT_MEMORY_DEFAULT,
  CUT_MEMORY_KEY,
  cutMoment,
  readCutMemory,
  saveCutMemory,
  tipOf,
} from "./cutMemory";

/** Une étagère en mémoire, comme le stockage du navigateur. */
function shelf(start: Record<string, string> = {}) {
  const items = new Map(Object.entries(start));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

/** Ce que la coupe retient sur l'appareil (F-19) : absent, ancien, abîmé, tout se relit. */
describe("la mémoire de la coupe", () => {
  it("sa clé suit la forme o27.<nom>.v<n>", () => {
    expect(CUT_MEMORY_KEY).toMatch(/^o27\.[a-z]+\.v\d+$/);
  });

  it("absente, ou sans stockage : la valeur de départ", () => {
    expect(readCutMemory(shelf())).toEqual(CUT_MEMORY_DEFAULT);
    expect(readCutMemory(null)).toEqual(CUT_MEMORY_DEFAULT);
    expect(saveCutMemory(null, CUT_MEMORY_DEFAULT)).toBe(false);
  });

  it("abîmée ou d'une autre forme : la valeur de départ, champ par champ", () => {
    expect(readCutMemory(shelf({ [CUT_MEMORY_KEY]: "{pas du json" }))).toEqual(CUT_MEMORY_DEFAULT);
    expect(readCutMemory(shelf({ [CUT_MEMORY_KEY]: "[1,2]" }))).toEqual(CUT_MEMORY_DEFAULT);
    const odd = JSON.stringify({ zone: -1, world: "oui", view: "carte", held: 1, picked: "oui" });
    expect(readCutMemory(shelf({ [CUT_MEMORY_KEY]: odd }))).toEqual(CUT_MEMORY_DEFAULT);
    const old = JSON.stringify({ zone: 2 });
    expect(readCutMemory(shelf({ [CUT_MEMORY_KEY]: old }))).toEqual({
      ...CUT_MEMORY_DEFAULT,
      zone: 2,
    });
  });

  it("écrite puis relue, elle est la même", () => {
    const store = shelf();
    const memory = { zone: 1, world: true, view: "table", held: true, picked: true } as const;
    expect(saveCutMemory(store, memory)).toBe(true);
    expect(readCutMemory(store)).toEqual(memory);
  });
});

describe("les moments de la coupe", () => {
  const seen = { ...CUT_MEMORY_DEFAULT, zone: 1, world: true };

  it("la toute première fois, rien n'est mis en scène", () => {
    expect(cutMoment(CUT_MEMORY_DEFAULT, 1, true)).toBeNull();
  });

  it("l'océan qui s'ouvre au-dessus de la goutte", () => {
    expect(cutMoment({ ...seen, world: false }, 1, true)).toEqual({ type: "ocean" });
  });

  it("une remontée, de l'ancienne zone à la nouvelle ; rien sans changement", () => {
    expect(cutMoment(seen, 2, true)).toEqual({ type: "ascent", from: 1, to: 2 });
    expect(cutMoment(seen, 1, true)).toBeNull();
  });
});

describe("l'astuce de l'appui long (G-19)", () => {
  it("d'abord sur votre cellule, puis sur l'eau quand la coupe bouge, puis plus rien", () => {
    expect(tipOf(CUT_MEMORY_DEFAULT, false)).toBe("cut.tip");
    expect(tipOf(CUT_MEMORY_DEFAULT, true)).toBe("cut.tip");
    const held = { ...CUT_MEMORY_DEFAULT, held: true };
    expect(tipOf(held, false)).toBeNull();
    expect(tipOf(held, true)).toBe("cut.tipWater");
    expect(tipOf({ ...held, picked: true }, true)).toBeNull();
  });

  it("fait une fois, l'appui long ne se rappelle plus, même la page rechargée (demande du propriétaire, 21/12/2026)", () => {
    const store = shelf();
    const first = readCutMemory(store);
    expect(tipOf(first, false)).toBe("cut.tip");
    // L'appui long sur votre cellule a servi : la coupe le retient sur l'appareil.
    expect(saveCutMemory(store, { ...first, held: true })).toBe(true);
    expect(tipOf(readCutMemory(store), false)).toBeNull();
  });
});
