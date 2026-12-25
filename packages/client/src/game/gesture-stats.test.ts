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
    expect(gestureLabel("railTuto")).toBe("gesture.railTuto");
    expect(gestureLabel("sortieThree")).toBe("gesture.sortieThree");
    expect(gestureLabel("tutoSkipAll")).toBe("gesture.tutoSkipAll");
    expect(gestureLabel("undo")).toBe("gesture.undo");
    expect(gestureLabel("tabMap")).toBe("tab.map");
    expect(gestureLabel("inconnu")).toBeNull();
    expect(gestureLabel("toString")).toBeNull();
  });

  it("nomme encore les gestes de la carte d'avant, comptés par les sites restés ouverts", () => {
    for (const gesture of ["cutMenu", "cutMenuTable", "cutMenuCut", "cutMenuMove", "cutPickCell"]) {
      expect(gestureLabel(gesture)).toBe(`gesture.${gesture}`);
    }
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

  it("les relevés du compagnon retiré se lisent encore (ADR 0170, C-17)", () => {
    const stats = readGestures([
      { geste: "rubCompanion", nombre: 3 },
      { geste: "tutoGoCompanion", nombre: 2 },
      { geste: "tutoOkCompanion", nombre: 1 },
      { geste: "foldHelpCompanion", nombre: 4 },
    ]);
    expect(stats?.rubrics).toEqual([{ gesture: "rubCompanion", count: 3, label: "rub.companion" }]);
    expect(stats?.tutorials).toEqual([
      { id: "Companion", label: "tuto.Companion.title", started: 2, done: 1, skipped: 0 },
    ]);
    expect(stats?.others).toEqual([
      { gesture: "foldHelpCompanion", count: 4, label: "gesture.foldHelpCompanion" },
    ]);
  });

  it("ne montre rien quand le serveur n'a rien donné", () => {
    expect(readGestures(null)).toBeNull();
    expect(readGestures([])).toEqual({
      portrait: { figures: [], waters: [], outlines: [] },
      tabs: [],
      rubrics: [],
      tutorials: [],
      tutorialTiming: [],
      help: [],
      others: [],
    });
  });

  it("range les tutos à part : commencés, finis, passés, dans l'ordre de la table", () => {
    const stats = readGestures([
      { geste: "tutoGoBuild", nombre: 4 },
      { geste: "tutoOkBuild", nombre: 3 },
      { geste: "tutoNoBuild", nombre: 1 },
      { geste: "tutoGoHarvest", nombre: 5 },
      { geste: "tutoOkHarvest", nombre: 5 },
      { geste: "knowLong", nombre: 2 },
      { geste: "tutoFirstFast", nombre: 6 },
      { geste: "tutoScrolled", nombre: 3 },
      { geste: "tutoGoInconnu", nombre: 9 },
    ]);
    expect(stats?.tutorials).toEqual([
      { id: "Harvest", label: "tuto.Harvest.title", started: 5, done: 5, skipped: 0 },
      { id: "Build", label: "tuto.Build.title", started: 4, done: 3, skipped: 1 },
    ]);
    expect(stats?.tutorialTiming.map((total) => [total.gesture, total.label])).toEqual([
      ["tutoFirstFast", "gesture.tutoFirstFast"],
      ["knowLong", "gesture.knowLong"],
      ["tutoScrolled", "gesture.tutoScrolled"],
    ]);
    expect(stats?.others).toEqual([]);
  });

  it("range la page « Aide » à part : ouverte, pendant un tuto, rejouée, chaque question", () => {
    const stats = readGestures([
      { geste: "faqEnergy", nombre: 2 },
      { geste: "helpOpen", nombre: 7 },
      { geste: "tutoReplay", nombre: 1 },
      { geste: "faqInconnu", nombre: 9 },
    ]);
    expect(stats?.help.map((total) => [total.gesture, total.count, total.label])).toEqual([
      ["helpOpen", 7, "gesture.helpOpen"],
      ["tutoReplay", 1, "gesture.tutoReplay"],
      ["faqEnergy", 2, "faq.Energy.q"],
    ]);
    expect(stats?.others).toEqual([]);
    expect(stats?.tutorialTiming).toEqual([]);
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
