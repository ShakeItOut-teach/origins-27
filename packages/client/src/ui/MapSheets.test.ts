import { describe, expect, it } from "vitest";

import { readSheet, ruleOf } from "../game/tokenSheet.fixture";

const mapCss = readSheet("../ui/MapView.css");
const tripsCss = readSheet("../ui/MapTrips.css");

const sideOf = (rule: string, side: "width" | "height"): number =>
  Number(new RegExp(`(?:^|[\\s;])${side}: (\\d+)px`).exec(rule)?.[1] ?? 0);

describe("les feuilles de la carte", () => {
  it("la pastille du repos contient son icône de 20 px (G-05)", () => {
    const badge = ruleOf(mapCss, ".map-ring-rest");
    expect(sideOf(badge, "width")).toBeGreaterThanOrEqual(20);
    expect(sideOf(badge, "height")).toBeGreaterThanOrEqual(20);
  });

  it("les étiquettes de la carte suivent les échelles (G-42, G-44)", () => {
    for (const css of [mapCss, tripsCss]) {
      const spacings = [...css.matchAll(/\n\s+(?:padding|gap|margin|top|bottom)[a-z-]*: ([^;]+);/g)]
        .map(([, value = ""]) => value)
        .filter((value) => /\d+px/.test(value));
      expect(spacings).toEqual([]);
      const lines = [
        ...css.matchAll(/line-height: ([^;]+);/g),
        ...css.matchAll(/font: [^;/]+\/ ([\d.a-z]+)/g),
      ].map(([, value = ""]) => value);
      for (const value of lines) expect(["1", "1.1", "1.35"]).toContain(value);
      expect(lines.length).toBeGreaterThan(0);
    }
  });

  it("le doigt passe à travers le bouton d'un point, qui vient devant au clavier", () => {
    expect(ruleOf(mapCss, ".map-dot")).toContain("pointer-events: none");
    expect(ruleOf(mapCss, ".map-dot:focus-visible")).toContain("z-index: var(--layer-cut-mark)");
  });

  it("les chiffres de la ligne du bas sont en Plex Mono (G-39)", () => {
    expect(ruleOf(mapCss, ".map-line span")).toContain("font-family: var(--font-number)");
  });

  it("le niveau d'un prédateur est une pilule au filet (G-06)", () => {
    const pill = ruleOf(mapCss, ".map-level");
    expect(pill).toContain("border: var(--line)");
    expect(pill).toContain("background: var(--cut-pill)");
  });

  it("une étiquette de la carte est sur --cut-pill (G-27)", () => {
    for (const label of [".map-label", ".map-mark-text", ".map-line"]) {
      expect(ruleOf(mapCss, label), label).toContain("background: var(--cut-pill)");
    }
    expect(ruleOf(tripsCss, ".map-trip-time")).toContain("background: var(--cut-pill)");
  });

  it("un bouton de zoom éteint a le fond levé (G-12)", () => {
    const off = ruleOf(mapCss, ".map-zoom .cut-round:disabled");
    expect(off).toContain("background: var(--raised)");
    expect(off).toContain("border-style: dashed");
  });

  it("aucune règle ne change la taille d'une icône au trait, ni ne la cache", () => {
    expect(mapCss).not.toMatch(/\bsvg\b[^{]*\{/);
  });
});
