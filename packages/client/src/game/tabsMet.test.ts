import { describe, expect, it } from "vitest";
import {
  TABS_MET_KEY,
  TABS_MET_V1_KEY,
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

function shelves(values: Readonly<Record<string, string>>): Pick<Storage, "getItem" | "setItem"> {
  const kept = new Map(Object.entries(values));
  return {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, next) => {
      kept.set(key, next);
    },
  };
}

const ALL: readonly Tab[] = ["cell", "evolve", "map", "stories", "season", "alliance"];

describe("les onglets qui apparaissent un à un (ADR 0147, ADR 0172)", () => {
  it("à la naissance, la cellule seule : ses coffres d'arrivée d'abord", () => {
    expect(shownTabs(["cell"], [])).toEqual(["cell"]);
    expect(shownTabs(["cell", "evolve"], ["cell"], true)).toEqual(["cell"]);
    expect(newTab(["cell", "evolve"], ["cell"], true)).toBeNull();
    expect(newTab(["cell", "evolve"], ["cell"])).toBe("evolve");
  });

  it("le tuto en cours montre l'onglet où il mène, même jamais visité", () => {
    const met: Tab[] = ["cell", "evolve", "map"];
    expect(shownTabs(ALL, met)).toEqual(["cell", "evolve", "map", "stories"]);
    expect(shownTabs(ALL, met, false, ["season"])).toEqual([...met, "stories", "season"]);
    expect(shownTabs(["cell", "map"], ["cell"], false, ["season"])).toEqual(["cell", "map"]);
  });

  it("un seul nouveau à la fois, dans l'ordre de la barre", () => {
    expect(shownTabs(ALL, ["cell"])).toEqual(["cell", "evolve"]);
    expect(newTab(ALL, ["cell", "evolve", "map", "stories"])).toBe("season");
    expect(newTab(ALL, ["cell", "evolve", "map", "stories", "season"])).toBe("alliance");
    expect(newTab(ALL, ALL)).toBeNull();
  });

  it("un onglet annoncé et pas ouvert retient les autres, même rangés avant lui", () => {
    for (const [told, met, bar] of [
      ["alliance", ["cell"], ["cell", "alliance"]],
      ["season", ["cell", "evolve", "map"], ["cell", "evolve", "map", "season"]],
      ["stories", ["cell", "evolve"], ["cell", "evolve", "stories"]],
    ] as const) {
      expect(newTab(ALL, met, false, [told])).toBe(told);
      expect(shownTabs(ALL, met, false, [], [told])).toEqual(bar);
    }
  });

  it("l'onglet annoncé ne retient plus rien une fois ouvert, ni quand la table ne l'ouvre pas", () => {
    expect(newTab(ALL, ["cell", "season"], false, ["season"])).toBe("evolve");
    expect(newTab(["cell", "evolve", "map"], ["cell"], false, ["season"])).toBe("evolve");
  });

  it("un onglet retenu se montre quand un tuto y mène", () => {
    expect(shownTabs(ALL, ["cell"], false, ["map"], ["season"])).toEqual(["cell", "map", "season"]);
  });

  it("personne ne reste coincé : toucher les onglets de la barre finit par tous les ouvrir", () => {
    const some = (bits: number): Tab[] => ALL.filter((_, at) => ((bits >> at) & 1) === 1);
    for (let start = 0; start < 64; start++) {
      for (let known = 0; known < 64; known++) {
        const told = some(known);
        let met: readonly Tab[] = some(start);
        for (let touch = 0; touch < ALL.length; touch++) {
          const bar = shownTabs(ALL, met, false, [], told);
          expect(bar.filter((tab) => met.includes(tab))).toEqual([...met]);
          met = meet(met, bar.find((tab) => !met.includes(tab)) ?? "cell");
        }
        expect(shownTabs(ALL, met, false, [], told)).toEqual([...ALL]);
      }
    }
  });

  it("jamais un onglet que la table n'a pas ouvert, même déjà visité", () => {
    expect(shownTabs(["cell", "evolve"], ["cell", "evolve", "map"])).toEqual(["cell", "evolve"]);
    expect(newTab(["cell", "evolve"], ["cell", "evolve"])).toBeNull();
  });

  it("visiter un onglet le range parmi ceux vus, une fois", () => {
    const met = meet(["map"], "cell");
    expect(met).toEqual(["cell", "map"]);
    expect(meet(met, "map")).toBe(met);
  });

  it("un joueur sans rien de gardé a déjà vu ses onglets ; une partie neuve, aucun", () => {
    expect(readTabsMet(shelf(), ["cell", "evolve", "map"], false)).toEqual([
      "cell",
      "evolve",
      "map",
    ]);
    expect(readTabsMet(shelf(), ["cell"], true)).toEqual([]);
    expect(readTabsMet(shelf("{abîmé"), ["cell"], false)).toEqual(["cell"]);
  });

  it("ce qui est gardé se relit, sans rien d'inconnu", () => {
    const store = shelf();
    saveTabsMet(store, ["cell", "map"]);
    expect(store.saved).toBe('["cell","map"]');
    expect(readTabsMet(shelf('["cell","nope","map"]'), [], true)).toEqual(["cell", "map"]);
    expect(TABS_MET_KEY).toBe("o27.onglets.v2");
    expect(TABS_MET_V1_KEY).toBe("o27.onglets.v1");
  });
});

describe("un joueur qui revient avec les cinq onglets d'avant (ADR 0172, C-16)", () => {
  const before = (tabs: readonly string[]) => shelves({ [TABS_MET_V1_KEY]: JSON.stringify(tabs) });

  it("Plus déjà ouvert : les onglets qui le remplacent sont vus, aucun n'est annoncé", () => {
    const store = before(["heroes", "cell", "map", "stories", "more"]);
    const met = readTabsMet(store, ALL, false);
    expect(met).toEqual([...ALL]);
    expect(newTab(ALL, met)).toBeNull();
  });

  it("seuls les onglets ouverts aujourd'hui sont vus : les suivants s'annonceront", () => {
    const store = before(["heroes", "cell", "map", "more"]);
    const met = readTabsMet(store, ["cell", "evolve", "map"], false);
    expect(met).toEqual(["cell", "evolve", "map"]);
    expect(newTab(ALL, met)).toBe("stories");
  });

  it("Plus jamais ouvert : ses onglets restent nouveaux, un à un", () => {
    const met = readTabsMet(before(["heroes", "cell", "map"]), ALL, false);
    expect(met).toEqual(["cell", "map"]);
    expect(newTab(ALL, met)).toBe("evolve");
  });

  it("la nouvelle clé passe devant l'ancienne, qui n'est ni changée ni effacée", () => {
    const store = before(["heroes", "cell", "more"]);
    saveTabsMet(store, ["cell"]);
    expect(readTabsMet(store, ALL, false)).toEqual(["cell"]);
    expect(store.getItem(TABS_MET_V1_KEY)).toBe('["heroes","cell","more"]');
  });
});

describe("les onglets gardés sur l'appareil", () => {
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
    for (const value of [null, "{abîmé", "3", '{"cell":1}', '["nope","more"]']) {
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
    expect(tabTold(store, "season")).toBe(false);
  });
});
