import { describe, expect, it } from "vitest";
import { ALLIANCE_GLYPH, ENGRAVED_RUBRICS, rubricGlyph, SCREEN_GLYPHS, TAB_GLYPHS } from "./glyphs";
import { TABS } from "./tabs";

describe("les gravures d'interface qui restent (ADR 0089)", () => {
  it("dessine chaque onglet, les trois rubriques encore gravées, le cadenas et l'alliance", () => {
    const all = [
      ...TABS.map((tab) => TAB_GLYPHS[tab]),
      ...ENGRAVED_RUBRICS.map((rubric) => rubricGlyph(rubric).layers),
      SCREEN_GLYPHS.lock,
      ALLIANCE_GLYPH,
    ];
    // Les onglets et les boutons du haut sont au trait (ADR 0138) : restent le compagnon, les
    // rivaux et la défense (marques des rivaux, concours, Centrosome), le cadenas (G-07) et
    // l'alliance.
    expect(all).toHaveLength(5 + 3 + 1 + 1);
    for (const layers of all) {
      // Au moins une forme gravée (ombre, papier, contour), pas seulement des traits.
      expect(layers.some((layer) => layer.kind === "body")).toBe(true);
      // Chaque tracé part de l'intérieur de la grille de 48 points.
      for (const layer of layers) {
        for (const m of layer.d.matchAll(/M(-?[\d.]+) (-?[\d.]+)/g)) {
          expect(Number(m[1])).toBeGreaterThanOrEqual(0);
          expect(Number(m[1])).toBeLessThanOrEqual(48);
          expect(Number(m[2])).toBeGreaterThanOrEqual(0);
          expect(Number(m[2])).toBeLessThanOrEqual(48);
        }
      }
    }
  });

  it("chaque rubrique gravée porte son nom de gravure", () => {
    expect(ENGRAVED_RUBRICS.map((rubric) => rubricGlyph(rubric).name)).toEqual([
      "rubric-companion",
      "rubric-rivals",
      "rubric-defense",
    ]);
  });
});
