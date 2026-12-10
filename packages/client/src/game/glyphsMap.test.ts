import { describe, expect, it } from "vitest";
import { MAP_GLYPHS, mapGlyphName } from "./glyphsMap";
import { OCEAN_GLYPH, RUBRIC_GLYPHS_A } from "./glyphsRubricsA";

describe("les icônes gravées de la goutte et de l'océan (ADR 0090)", () => {
  it("dessine les sept boutons, chacun avec une forme gravée dans la grille de 48 points", () => {
    expect(Object.keys(MAP_GLYPHS).sort()).toEqual(
      ["autoHarvest", "back", "events", "goTo", "layers", "migrate", "world"].sort(),
    );
    for (const layers of Object.values(MAP_GLYPHS)) {
      expect(layers.some((layer) => layer.kind === "body")).toBe(true);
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

  it("reprend le dessin des rubriques : l'océan, la goutte, la source chaude", () => {
    expect(MAP_GLYPHS.world).toBe(OCEAN_GLYPH);
    expect(MAP_GLYPHS.back).toBe(RUBRIC_GLYPHS_A.chart);
    expect(MAP_GLYPHS.events).toBe(RUBRIC_GLYPHS_A.events);
  });
});

describe("le nom d'une icône reprise d'une rubrique", () => {
  it("garde celui de la rubrique : même pointillé partout", () => {
    expect(mapGlyphName("world")).toBe("rubric-ocean");
    expect(mapGlyphName("back")).toBe("rubric-chart");
    expect(mapGlyphName("events")).toBe("rubric-events");
    expect(mapGlyphName("goTo")).toBe("map-goTo");
  });
});
