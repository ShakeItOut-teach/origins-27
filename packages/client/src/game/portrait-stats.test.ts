import { FIGURE_IDS, OUTLINE_IDS, WATER_IDS, portraitGestures } from "@o27/data";
import type { Portrait } from "@o27/data";
import { describe, expect, it } from "vitest";
import { gestureShare, readGestures } from "./gesture-stats";
import { guardScreenText } from "./guardText";
import { portraitTotals } from "./portrait-stats";

const row = (geste: string, nombre: number) => ({ jour: "2027-01-04", palier: 0, geste, nombre });
const PLAIN: Portrait = { figure: "cell", water: "night", outline: "membrane" };

describe("les photos de profil, sur l'écran du gardien (C-17, ADR 0187)", () => {
  it("la part de chaque figure, de chaque eau et de chaque contour, à part des autres gestes", () => {
    const stats = readGestures([
      row("figureCell", 1),
      row("figureHerosAmmonite", 2),
      row("figureStegosaur", 1),
      row("waterCobalt", 4),
      row("outlineFerns", 3),
      row("outlineMembrane", 1),
      row("goTo", 9),
    ]);
    if (stats === null) throw new Error("gestes attendus");
    const { figures, waters, outlines } = portraitTotals(stats.counts);
    expect(figures.map((total) => [total.label, gestureShare(total, figures)])).toEqual([
      ["hero.heros-ammonite.name", 50],
      ["portrait.cell", 25],
      ["lineage.stegosaur.name", 25],
    ]);
    expect(waters.map((total) => total.label)).toEqual(["pigment.cobalt"]);
    expect(outlines.map((total) => total.label)).toEqual(["portrait.ferns", "portrait.membrane"]);
    expect(stats.others.map((total) => total.gesture)).toEqual(["goTo"]);
  });

  it("chaque choix que le serveur compte a son nom à l'écran, et aucun autre", () => {
    const every = [
      ...FIGURE_IDS.map((figure) => ({ ...PLAIN, figure })),
      ...WATER_IDS.map((water) => ({ ...PLAIN, water })),
      ...OUTLINE_IDS.map((outline) => ({ ...PLAIN, outline })),
    ];
    const names = [...new Set(every.flatMap(portraitGestures))];
    const stats = readGestures([...names, "figureLicorne"].map((name) => row(name, 1)));
    if (stats === null) throw new Error("gestes attendus");
    const { figures, waters, outlines } = portraitTotals(stats.counts);
    const shown = [...figures, ...waters, ...outlines];
    expect(shown.map((total) => total.gesture).sort()).toEqual([...names].sort());
    expect(new Set(figures.map((total) => guardScreenText("fr", total.label))).size).toBe(
      FIGURE_IDS.length,
    );
  });
});
