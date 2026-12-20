import { ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { engraved, rubricGlyph, SCREEN_GLYPHS, TAB_GLYPHS } from "./glyphs";
import { ORGANELLE_GLYPHS } from "./glyphsOrganelles";
import { rubricsOf, TABS } from "./tabs";

/** Toutes les rubriques, comme à un palier sans fin, dans une alliance. */
const RUBRIC_DRAWINGS = TABS.flatMap((tab) =>
  rubricsOf(tab, { tier: Number.POSITIVE_INFINITY, inAlliance: true })
    .filter(engraved)
    .map((rubric) => rubricGlyph(rubric, false).layers),
);

describe("les icônes gravées des quatorze bâtiments (G-01, G-04, ADR 0104)", () => {
  it("dessine chaque bâtiment, gravé, dans la grille de 48 points", () => {
    expect(Object.keys(ORGANELLE_GLYPHS).sort()).toEqual([...ORGANELLE_IDS].sort());
    for (const id of ORGANELLE_IDS) {
      const layers = ORGANELLE_GLYPHS[id];
      // Au moins une forme gravée (ombre, papier, contour), pas seulement des traits.
      expect(
        layers.some((layer) => layer.kind === "body"),
        id,
      ).toBe(true);
      for (const layer of layers) {
        for (const m of layer.d.matchAll(/M(-?[\d.]+) (-?[\d.]+)/g)) {
          expect(Number(m[1]), id).toBeGreaterThanOrEqual(0);
          expect(Number(m[1]), id).toBeLessThanOrEqual(48);
          expect(Number(m[2]), id).toBeGreaterThanOrEqual(0);
          expect(Number(m[2]), id).toBeLessThanOrEqual(48);
        }
      }
    }
  });

  it("deux bâtiments n'ont jamais le même dessin, ni celui d'un onglet ou d'un bouton", () => {
    const drawn = (layers: readonly { readonly d: string }[]): string =>
      layers.map((layer) => layer.d).join("|");
    const buildings = ORGANELLE_IDS.map((id) => drawn(ORGANELLE_GLYPHS[id]));
    expect(new Set(buildings).size).toBe(ORGANELLE_IDS.length);
    const others = new Set(
      [
        ...TABS.map((tab) => TAB_GLYPHS[tab]),
        ...RUBRIC_DRAWINGS,
        ...Object.values(SCREEN_GLYPHS),
      ].map(drawn),
    );
    for (const building of buildings) expect(others.has(building)).toBe(false);
  });

  it("chaque bâtiment a son pigment : un lavis au moins, jamais une forme sans teinte seule", () => {
    for (const id of ORGANELLE_IDS) {
      const washed = ORGANELLE_GLYPHS[id].filter(
        (layer) => layer.kind === "body" && layer.wash !== undefined,
      );
      expect(washed.length, id).toBeGreaterThan(0);
    }
  });
});
