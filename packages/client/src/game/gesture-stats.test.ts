import { describe, expect, it } from "vitest";
import { gestureLabel, gestureShare, readGestures } from "./gesture-stats";
import { gestureName } from "./tabs";

describe("les gestes sur l'écran du gardien", () => {
  it("nomme un onglet et une rubrique par leur texte, pas un autre geste", () => {
    expect(gestureName("tabEvolve")).toBe("tab.evolve");
    expect(gestureName("rubDefense")).toBe("rub.defense");
    expect(gestureName("tabNothing")).toBeNull();
    expect(gestureName("goTo")).toBeNull();
  });

  it("nomme aussi les autres gestes, jamais par leur nom de code", () => {
    expect(gestureLabel("goTo")).toBe("gesture.goTo");
    expect(gestureLabel("stockOpen")).toBe("gesture.stockOpen");
    expect(gestureLabel("stockNewSeen")).toBe("gesture.stockNewSeen");
    expect(gestureLabel("tooOldSeen")).toBe("gesture.tooOldSeen");
    expect(gestureLabel("foeAtSeen")).toBe("gesture.foeAtSeen");
    expect(gestureLabel("foeAtMap")).toBe("gesture.foeAtMap");
    expect(gestureLabel("spotBack")).toBe("gesture.spotBack");
    expect(gestureLabel("tabMap")).toBe("tab.map");
    expect(gestureLabel("inconnu")).toBeNull();
    expect(gestureLabel("toString")).toBeNull();
  });

  it("additionne les jours et les paliers, puis range du plus ouvert au moins ouvert", () => {
    const stats = readGestures([
      { jour: "2026-12-03", palier: 4, geste: "tabMap", nombre: 3 },
      { jour: "2026-12-04", palier: 5, geste: "tabMap", nombre: 2 },
      { jour: "2026-12-04", palier: 5, geste: "tabEvolve", nombre: 9 },
      { jour: "2026-12-04", palier: 5, geste: "rubStock", nombre: "4" },
      { jour: "2026-12-04", palier: 5, geste: "goTo", nombre: 1 },
      { jour: "2026-12-04", palier: 5, geste: "gesteFutur", nombre: 6 },
      { jour: "2026-12-04", palier: 5, nombre: 7 },
    ]);
    expect(stats?.tabs.map((total) => [total.gesture, total.count])).toEqual([
      ["tabEvolve", 9],
      ["tabMap", 5],
    ]);
    expect(stats?.rubrics.map((total) => total.label)).toEqual(["rub.stock"]);
    expect(stats?.others.map((total) => [total.gesture, total.label])).toEqual([
      ["goTo", "gesture.goTo"],
    ]);
  });

  it("ne montre rien quand le serveur n'a rien donné", () => {
    expect(readGestures(null)).toBeNull();
    expect(readGestures([])).toEqual({ tabs: [], rubrics: [], others: [] });
  });

  it("donne la part de chaque onglet", () => {
    const stats = readGestures([
      { geste: "tabMap", nombre: 1 },
      { geste: "tabCell", nombre: 3 },
    ]);
    const tabs = stats?.tabs ?? [];
    expect(tabs.map((total) => gestureShare(total, tabs))).toEqual([75, 25]);
    expect(gestureShare({ gesture: "tabMap", count: 0, label: "tab.map" }, [])).toBe(0);
  });
});
