import { describe, expect, it } from "vitest";
import {
  TABS_MET_KEY,
  TABS_TOLD_KEY,
  meet,
  newTab,
  readTabsMet,
  saveTabsMet,
  shownTabs,
  tabTold,
  tellTab,
} from "./tabsMet";
import type { Tab } from "./tabs";

function shelf(value: string | null = null): Pick<Storage, "getItem" | "setItem"> & {
  saved: string | null;
} {
  return {
    saved: value,
    getItem() {
      return this.saved;
    },
    setItem(_key: string, next: string) {
      this.saved = next;
    },
  };
}

describe("les onglets qui apparaissent un à un (ADR 0147)", () => {
  it("à la naissance, les héros seuls : les coffres d'arrivée d'abord", () => {
    expect(shownTabs(["cell", "heroes"], [])).toEqual(["heroes"]);
    expect(newTab(["cell", "heroes"], [])).toBe("heroes");
  });

  it("les héros visités, la cellule se montre, nouvelle", () => {
    expect(shownTabs(["cell", "heroes"], ["heroes"])).toEqual(["cell", "heroes"]);
    expect(newTab(["cell", "heroes"], ["heroes"])).toBe("cell");
  });

  it("tant que les coffres d'arrivée attendent, la cellule attend aussi ; jamais une barre vide", () => {
    expect(shownTabs(["cell", "heroes"], ["heroes"], true)).toEqual(["heroes"]);
    expect(newTab(["cell", "heroes"], ["heroes"], true)).toBeNull();
    expect(shownTabs(["cell", "heroes"], [], true)).toEqual(["heroes"]);
  });

  it("l'arrivée n'a pas pu se montrer et la cellule a été vue d'abord : les Héros restent là tant que les coffres sont fermés", () => {
    expect(shownTabs(["cell", "heroes"], ["cell"], true)).toEqual(["cell", "heroes"]);
    expect(newTab(["cell", "heroes"], ["cell"], true)).toBe("heroes");
    const open: Tab[] = ["cell", "map", "heroes", "stories", "more"];
    expect(shownTabs(open, ["cell", "map"], true)).toEqual(["cell", "map", "heroes"]);
  });

  it("le tuto en cours montre l'onglet où il mène, même jamais visité", () => {
    const open: Tab[] = ["cell", "map", "heroes", "stories", "more"];
    const met: Tab[] = ["heroes", "cell", "map"];
    expect(shownTabs(open, met)).toEqual(["cell", "map", "heroes", "stories"]);
    expect(shownTabs(open, met, false, ["more"])).toEqual(open);
    expect(shownTabs(["cell", "heroes"], ["heroes"], false, ["more"])).toEqual(["cell", "heroes"]);
  });

  it("un seul nouveau à la fois, Plus en dernier, toujours dans l'ordre de la barre", () => {
    const open: Tab[] = ["cell", "map", "heroes", "stories", "more"];
    expect(shownTabs(open, ["heroes", "cell"])).toEqual(["cell", "map", "heroes"]);
    expect(shownTabs(open, ["heroes", "cell", "map", "stories"])).toEqual(open);
    expect(newTab(open, ["heroes", "cell", "map", "stories"])).toBe("more");
  });

  it("un onglet annoncé et pas ouvert retient les autres, même rangés avant lui", () => {
    const open: Tab[] = ["cell", "map", "heroes", "stories", "more"];
    for (const [told, met, bar] of [
      ["more", ["heroes", "cell"], ["cell", "heroes", "more"]],
      ["more", ["heroes", "cell", "map"], ["cell", "map", "heroes", "more"]],
      ["stories", ["heroes", "cell"], ["cell", "heroes", "stories"]],
    ] as const) {
      expect(newTab(open, met, false, [told])).toBe(told);
      expect(shownTabs(open, met, false, [], [told])).toEqual(bar);
    }
  });

  it("l'onglet annoncé ne retient plus rien une fois ouvert, ni quand la table ne l'ouvre pas", () => {
    const open: Tab[] = ["cell", "map", "heroes", "stories", "more"];
    expect(newTab(open, ["heroes", "cell", "more"], false, ["more"])).toBe("map");
    expect(newTab(["cell", "map", "heroes"], ["heroes", "cell"], false, ["more"])).toBe("map");
  });

  it("un onglet retenu se montre quand un tuto y mène ; les coffres d'arrivée passent d'abord", () => {
    const open: Tab[] = ["cell", "map", "heroes", "stories", "more"];
    expect(shownTabs(open, ["heroes", "cell"], false, ["map"], ["more"])).toEqual([
      "cell",
      "map",
      "heroes",
      "more",
    ]);
    expect(newTab(open, ["cell"], true, ["more"])).toBe("heroes");
  });

  it("personne ne reste coincé : toucher les onglets de la barre finit par tous les ouvrir", () => {
    const open: Tab[] = ["cell", "map", "heroes", "stories", "more"];
    const some = (bits: number): Tab[] => open.filter((_, at) => ((bits >> at) & 1) === 1);
    for (let start = 0; start < 32; start++) {
      for (let known = 0; known < 32; known++) {
        const told = some(known);
        let met: readonly Tab[] = some(start);
        for (let touch = 0; touch < open.length; touch++) {
          const bar = shownTabs(open, met, false, [], told);
          expect(bar).toEqual(expect.arrayContaining([...met]));
          met = meet(met, bar.find((tab) => !met.includes(tab)) ?? "cell");
        }
        expect(shownTabs(open, met, false, [], told)).toEqual(open);
      }
    }
  });

  it("jamais un onglet que la table n'a pas ouvert, même déjà visité", () => {
    expect(shownTabs(["cell", "heroes"], ["heroes", "cell", "map"])).toEqual(["cell", "heroes"]);
    expect(newTab(["cell", "heroes"], ["heroes", "cell"])).toBeNull();
  });

  it("visiter un onglet le range parmi ceux vus, une fois", () => {
    expect(meet([], "cell")).toEqual(["cell"]);
    const met = meet(["cell"], "heroes");
    expect(met).toEqual(["heroes", "cell"]);
    expect(meet(met, "heroes")).toBe(met);
  });

  it("un joueur d'avant cette règle a déjà vu ses onglets ; une partie neuve, aucun", () => {
    expect(readTabsMet(shelf(), ["cell", "map", "heroes"], false)).toEqual([
      "cell",
      "map",
      "heroes",
    ]);
    expect(readTabsMet(shelf(), ["cell", "heroes"], true)).toEqual([]);
    expect(readTabsMet(shelf("{abîmé"), ["cell"], false)).toEqual(["cell"]);
  });

  it("ce qui est gardé se relit, sans rien d'inconnu", () => {
    const store = shelf();
    saveTabsMet(store, ["heroes", "cell"]);
    expect(store.saved).toBe('["heroes","cell"]');
    expect(readTabsMet(shelf('["cell","nope","heroes"]'), [], true)).toEqual(["heroes", "cell"]);
    expect(TABS_MET_KEY).toBe("o27.onglets.v1");
  });

  it("un appareil qui refuse d'écrire ne bloque rien", () => {
    const refusing = {
      getItem: () => null,
      setItem: () => {
        throw new Error("plein");
      },
    };
    expect(() => {
      saveTabsMet(refusing, ["cell"]);
    }).not.toThrow();
  });
});

describe("les onglets déjà annoncés sur cet appareil (F-19)", () => {
  it("rien de gardé, ou une valeur abîmée : pas encore annoncé", () => {
    for (const value of [null, "{abîmé", "3", '{"cell":1}', '["nope"]']) {
      expect(tabTold(shelf(value), "cell")).toBe(false);
    }
    expect(tabTold(null, "cell")).toBe(false);
    expect(TABS_TOLD_KEY).toBe("o27.onglets-annonces.v1");
  });

  it("un onglet annoncé se garde une fois, avec les autres", () => {
    const store = shelf('["nope","cell"]');
    tellTab(store, "map");
    tellTab(store, "map");
    expect(store.saved).toBe('["cell","map"]');
    expect(tabTold(store, "map")).toBe(true);
    expect(tabTold(store, "more")).toBe(false);
  });
});
