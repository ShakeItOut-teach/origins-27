import { EVOLUTION_BRANCHES, MUTATION_IDS, ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { engraved, rubricGlyph, SCREEN_GLYPHS, TAB_GLYPHS } from "./glyphs";
import { BRANCH_GLYPHS } from "./glyphsBranches";
import { GENE_GLYPHS } from "./glyphsGenes";
import { ORGANELLE_GLYPHS } from "./glyphsOrganelles";
import { STAT_GLYPHS, TROOP_STAT_GLYPHS } from "./glyphsTroopStats";
import { rubricsOf, TABS } from "./tabs";

const drawn = (layers: readonly { readonly d: string }[]): string =>
  layers.map((layer) => layer.d).join("|");

describe("les signes gravés du Centrosome (G-01, G-02, G-04, G-07, ADR 0131)", () => {
  it("l'attaque, le temps de naître et le nombre possédé sont gravés, dans la grille de 48 points", () => {
    for (const [name, layers] of Object.entries(TROOP_STAT_GLYPHS)) {
      expect(
        layers.some((layer) => layer.kind === "body" && layer.wash !== undefined),
        name,
      ).toBe(true);
      for (const layer of layers) {
        for (const m of layer.d.matchAll(/M(-?[\d.]+) (-?[\d.]+)/g)) {
          expect(Number(m[1]), name).toBeGreaterThanOrEqual(0);
          expect(Number(m[1]), name).toBeLessThanOrEqual(48);
          expect(Number(m[2]), name).toBeGreaterThanOrEqual(0);
          expect(Number(m[2]), name).toBeLessThanOrEqual(48);
        }
      }
    }
  });

  it("la défense est l'écu de la rubrique Défense, le cadenas celui de ce qui est fermé : rien de redessiné", () => {
    expect(STAT_GLYPHS.defense.layers).toBe(rubricGlyph("defense", false).layers);
    expect(STAT_GLYPHS.lock.layers).toBe(SCREEN_GLYPHS.lock);
  });

  it("un signe neuf n'a jamais le dessin d'un autre signe du jeu (un rôle, un dessin)", () => {
    const own = Object.values(TROOP_STAT_GLYPHS).map(drawn);
    expect(new Set(own).size).toBe(own.length);
    const rubrics = TABS.flatMap((tab) =>
      rubricsOf(tab, { tier: Number.POSITIVE_INFINITY, inAlliance: true })
        .filter(engraved)
        .map((rubric) => rubricGlyph(rubric, false).layers),
    );
    const others = new Set(
      [
        ...MUTATION_IDS.map((id) => GENE_GLYPHS[id]),
        ...ORGANELLE_IDS.map((id) => ORGANELLE_GLYPHS[id]),
        ...EVOLUTION_BRANCHES.map((branch) => BRANCH_GLYPHS[branch]),
        ...TABS.map((tab) => TAB_GLYPHS[tab]),
        ...rubrics,
        ...Object.values(SCREEN_GLYPHS),
      ].map(drawn),
    );
    for (const glyph of own) expect(others.has(glyph)).toBe(false);
  });

  it("chaque signe a son nom de gravure, unique", () => {
    const names = Object.values(STAT_GLYPHS).map((glyph) => glyph.name);
    expect(new Set(names).size).toBe(names.length);
  });
});
