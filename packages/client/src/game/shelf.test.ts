import { afterEach, describe, expect, it, vi } from "vitest";
import { deviceShelf, readJson, readText, tabShelf, writeJson, writeText } from "./shelf";
import type { Shelf } from "./shelf";

function memoryShelf(
  start: Record<string, string> = {},
): Shelf & { readonly data: Map<string, string> } {
  const data = new Map(Object.entries(start));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

const broken: Shelf = {
  getItem: () => {
    throw new Error("bloqué");
  },
  setItem: () => {
    throw new Error("plein");
  },
};

describe("le stockage de l'appareil ne casse jamais le jeu (F-19)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ["celui de l'appareil", "localStorage", deviceShelf],
    ["celui de l'onglet", "sessionStorage", tabShelf],
  ] as const)("%s ; accès refusé, ou pas de navigateur : `null`", (_, name, read) => {
    const shelf = memoryShelf();
    vi.stubGlobal("window", { [name]: shelf });
    expect(read()).toBe(shelf);
    vi.stubGlobal("window", Object.defineProperty({}, name, { get: () => broken.getItem("") }));
    expect(read()).toBeNull();
    vi.stubGlobal("window", undefined);
    expect(read()).toBeNull();
  });

  it("un texte brut se relit tel quel ; rien, bloqué ou absent : `null`", () => {
    expect(readText(memoryShelf({ "o27.brut.v1": "table" }), "o27.brut.v1")).toBe("table");
    for (const shelf of [memoryShelf(), broken, null])
      expect(readText(shelf, "o27.brut.v1")).toBeNull();
  });

  it("relit ce qui a été écrit", () => {
    const shelf = memoryShelf();
    expect(writeJson(shelf, "o27.essai.v1", { a: 1 })).toBe(true);
    expect(readJson(shelf, "o27.essai.v1")).toEqual({ a: 1 });
    expect(writeText(shelf, "o27.brut.v1", "table")).toBe(true);
    expect(shelf.data.get("o27.brut.v1")).toBe("table");
  });

  it("rien, abîmé, bloqué ou absent : `null` à la lecture", () => {
    expect(readJson(memoryShelf(), "o27.essai.v1")).toBeNull();
    expect(readJson(memoryShelf({ "o27.essai.v1": "{abîmé" }), "o27.essai.v1")).toBeNull();
    expect(readJson(broken, "o27.essai.v1")).toBeNull();
    expect(readJson(null, "o27.essai.v1")).toBeNull();
  });

  it("une écriture refusée ou sans stockage rend faux, sans erreur", () => {
    expect(writeJson(broken, "o27.essai.v1", 1)).toBe(false);
    expect(writeText(null, "o27.essai.v1", "x")).toBe(false);
  });
});
