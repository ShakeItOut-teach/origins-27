import { ORGANELLE_IDS } from "@o27/data";
import { afterEach, describe, expect, it } from "vitest";
import { buildingHomes, followHome } from "./buildingHomes";
import { countGesturesOn, pendingGestures } from "./gestures";
import type { Place } from "./tabs";

afterEach(() => {
  countGesturesOn(null);
});

/** Un rangement en mémoire, pour lire les gestes comptés. */
function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

const all = { tier: 12, inAlliance: true };

describe("ce qu'abrite chaque bâtiment, et le chemin vers son onglet (ADR 0104)", () => {
  it("mène les quatre nouveaux bâtiments à la rubrique qui les accueille", () => {
    expect(buildingHomes("plasmid", all)).toEqual([
      { place: { tab: "evolve", rubric: "cell" }, name: "research.title.cell" },
      { place: { tab: "evolve", rubric: "genes" }, name: "research.title.genes" },
    ]);
    expect(buildingHomes("reticulum", all)).toEqual([
      { place: { tab: "evolve", rubric: "troops" }, name: "research.title.troops" },
    ]);
    expect(buildingHomes("symbiosome", all)).toEqual([
      { place: { tab: "evolve", rubric: "companion" }, name: "research.title.companion" },
    ]);
    expect(buildingHomes("junctions", all)).toEqual([
      { place: { tab: "alliance", rubric: null }, name: "tab.alliance" },
    ]);
  });

  it("garde les onglets des dix organites, la Paroi vers la défense, les Récepteurs vers les rivaux", () => {
    expect(buildingHomes("wall", all)[0]?.place).toEqual({ tab: "rivals", rubric: "defense" });
    expect(buildingHomes("receptor", all)[0]?.place).toEqual({ tab: "rivals", rubric: "rivals" });
    expect(buildingHomes("vacuole", all)[0]?.place).toEqual({ tab: "quests", rubric: "stock" });
    expect(buildingHomes("lysosome", all)[0]?.name).toBe("tab.map");
    for (const id of ["nucleus", "mitochondrion", "ribosome", "nursery"] as const) {
      expect(buildingHomes(id, all)).toEqual([]);
    }
  });

  it("ne propose jamais un onglet ou une rubrique que le palier n'a pas ouverts", () => {
    // Au palier 4, le Plasmide existe, mais pas encore les évolutions : seuls les gènes.
    expect(buildingHomes("plasmid", { tier: 4, inAlliance: false })).toEqual([
      { place: { tab: "evolve", rubric: "genes" }, name: "research.title.genes" },
    ]);
    // Sans alliance, l'onglet Alliance n'existe pas.
    expect(buildingHomes("junctions", { tier: 12, inAlliance: false })).toEqual([]);
    for (const id of ORGANELLE_IDS)
      expect(buildingHomes(id, { tier: 0, inAlliance: false })).toEqual([]);
  });
});

describe("un lien « On y trouve » touché est compté (règle C-17)", () => {
  it("ouvre l'onglet visé et compte `buildingHomeLink` à chaque toucher", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const went: Place[] = [];
    const place: Place = { tab: "evolve", rubric: "genes" };
    followHome(place, (to) => went.push(to));
    followHome(place, (to) => went.push(to));
    expect(went).toEqual([place, place]);
    expect(pendingGestures(shelf)).toEqual({ buildingHomeLink: 2 });
  });
});
