import { MUTATION_IDS, ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { engraved, rubricGlyph, SCREEN_GLYPHS, TAB_GLYPHS } from "./glyphs";
import { GENE_GLYPHS } from "./glyphsGenes";
import { ORGANELLE_GLYPHS } from "./glyphsOrganelles";
import { rubricsOf, TABS } from "./tabs";

const drawn = (layers: readonly { readonly d: string }[]): string =>
  layers.map((layer) => layer.d).join("|");

describe("les icônes gravées des douze gènes (G-01, G-04, G-08, ADR 0112)", () => {
  it("dessine chaque gène, gravé, dans la grille de 48 points", () => {
    expect(Object.keys(GENE_GLYPHS).sort()).toEqual([...MUTATION_IDS].sort());
    for (const id of MUTATION_IDS) {
      const layers = GENE_GLYPHS[id];
      // Au moins une forme gravée (ombre, papier, contour) et lavée : pas seulement des traits.
      expect(
        layers.some((layer) => layer.kind === "body" && layer.wash !== undefined),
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

  it("deux gènes n'ont jamais le même dessin, ni celui d'un bâtiment, d'un onglet ou d'un bouton", () => {
    const genes = MUTATION_IDS.map((id) => drawn(GENE_GLYPHS[id]));
    expect(new Set(genes).size).toBe(MUTATION_IDS.length);
    const rubrics = TABS.flatMap((tab) =>
      rubricsOf(tab, { tier: Number.POSITIVE_INFINITY, inAlliance: true })
        .filter(engraved)
        .map((rubric) => rubricGlyph(rubric, false).layers),
    );
    const others = new Set(
      [
        ...ORGANELLE_IDS.map((id) => ORGANELLE_GLYPHS[id]),
        ...TABS.map((tab) => TAB_GLYPHS[tab]),
        ...rubrics,
        ...Object.values(SCREEN_GLYPHS),
      ].map(drawn),
    );
    for (const gene of genes) expect(others.has(gene)).toBe(false);
  });
});
