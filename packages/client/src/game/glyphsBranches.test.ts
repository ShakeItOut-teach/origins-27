import { EVOLUTION_BRANCHES, MUTATION_IDS, ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { engraved, rubricGlyph, SCREEN_GLYPHS, TAB_GLYPHS } from "./glyphs";
import { BRANCH_GLYPHS, BRANCH_TONES } from "./glyphsBranches";
import { GENE_GLYPHS } from "./glyphsGenes";
import { ORGANELLE_GLYPHS } from "./glyphsOrganelles";
import { rubricsOf, TABS } from "./tabs";

const drawn = (layers: readonly { readonly d: string }[]): string =>
  layers.map((layer) => layer.d).join("|");

describe("les icônes gravées des trois branches d'évolution (G-01, G-04, ADR 0120)", () => {
  it("dessine chaque branche, gravée et lavée de sa teinte, dans la grille de 48 points", () => {
    expect(Object.keys(BRANCH_GLYPHS).sort()).toEqual([...EVOLUTION_BRANCHES].sort());
    for (const branch of EVOLUTION_BRANCHES) {
      const layers = BRANCH_GLYPHS[branch];
      // Au moins une forme gravée lavée de la teinte de la branche : l'icône et les traits de
      // la branche disent la même chose.
      expect(
        layers.some((layer) => layer.kind === "body" && layer.wash === BRANCH_TONES[branch]),
        branch,
      ).toBe(true);
      for (const layer of layers) {
        for (const m of layer.d.matchAll(/M(-?[\d.]+) (-?[\d.]+)/g)) {
          expect(Number(m[1]), branch).toBeGreaterThanOrEqual(0);
          expect(Number(m[1]), branch).toBeLessThanOrEqual(48);
          expect(Number(m[2]), branch).toBeGreaterThanOrEqual(0);
          expect(Number(m[2]), branch).toBeLessThanOrEqual(48);
        }
      }
    }
  });

  it("une teinte de rôle par branche, trois teintes différentes (charte, § 3)", () => {
    expect(BRANCH_TONES).toEqual({ combat: "madder", defense: "prussian", harvest: "verdigris" });
  });

  it("deux branches n'ont jamais le même dessin, ni celui d'un gène, d'un bâtiment, d'un onglet ou d'un bouton", () => {
    const branches = EVOLUTION_BRANCHES.map((branch) => drawn(BRANCH_GLYPHS[branch]));
    expect(new Set(branches).size).toBe(EVOLUTION_BRANCHES.length);
    const rubrics = TABS.flatMap((tab) =>
      rubricsOf(tab, { tier: Number.POSITIVE_INFINITY, inAlliance: true })
        .filter(engraved)
        .map((rubric) => rubricGlyph(rubric, false).layers),
    );
    const others = new Set(
      [
        ...MUTATION_IDS.map((id) => GENE_GLYPHS[id]),
        ...ORGANELLE_IDS.map((id) => ORGANELLE_GLYPHS[id]),
        ...TABS.map((tab) => TAB_GLYPHS[tab]),
        ...rubrics,
        ...Object.values(SCREEN_GLYPHS),
      ].map(drawn),
    );
    for (const branch of branches) expect(others.has(branch)).toBe(false);
  });
});
