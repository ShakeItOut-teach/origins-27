import { BALANCE, EVOLUTION_IDS, MUTATION_IDS, ORGANELLE_IDS, TROOP_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import type { Layer } from "./engrave";
import { engraved, rubricGlyph, SCREEN_GLYPHS, TAB_GLYPHS } from "./glyphs";
import { BRANCH_GLYPHS, BRANCH_TONES } from "./glyphsBranches";
import { EVOLUTION_GLYPHS } from "./glyphsEvolutions";
import { GENE_GLYPHS } from "./glyphsGenes";
import { MAP_GLYPHS } from "./glyphsMap";
import { ORGANELLE_GLYPHS } from "./glyphsOrganelles";
import { troopLook } from "./glyphsTroops";
import { rubricsOf, TABS } from "./tabs";

const drawn = (layers: readonly Layer[]): string => layers.map((layer) => layer.d).join("|");

/** Tous les autres dessins du jeu : chacun fait autre chose qu'une évolution. */
function otherDrawings(): Set<string> {
  const rubrics = TABS.flatMap((tab) =>
    rubricsOf(tab, { tier: Number.POSITIVE_INFINITY, inAlliance: true })
      .filter(engraved)
      .map((rubric) => rubricGlyph(rubric, false).layers),
  );
  return new Set(
    [
      ...Object.values(BRANCH_GLYPHS),
      ...MUTATION_IDS.map((id) => GENE_GLYPHS[id]),
      ...ORGANELLE_IDS.map((id) => ORGANELLE_GLYPHS[id]),
      ...TROOP_IDS.map((id) => troopLook(id).layers),
      ...TABS.map((tab) => TAB_GLYPHS[tab]),
      ...rubrics,
      ...Object.values(SCREEN_GLYPHS),
      ...Object.values(MAP_GLYPHS),
    ].map(drawn),
  );
}

/**
 * Un dessin par évolution (choix 3A du propriétaire, 14/12, confirmé le 16/12/2026 ; G-04,
 * ADR 0120) : chacun dit ce que fait l'évolution, porte la teinte de sa branche, et ne
 * ressemble à aucun autre dessin du jeu.
 */
describe("les icônes gravées des douze évolutions (G-01, G-04, ADR 0120)", () => {
  it("chaque évolution a son dessin, lavé de la teinte de sa branche, dans la grille de 48", () => {
    expect(Object.keys(EVOLUTION_GLYPHS).sort()).toEqual([...EVOLUTION_IDS].sort());
    for (const id of EVOLUTION_IDS) {
      const layers = EVOLUTION_GLYPHS[id];
      const tone = BRANCH_TONES[BALANCE.evolutions[id].branch];
      expect(
        layers.some((layer) => layer.kind === "body" && layer.wash === tone),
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

  it("deux évolutions n'ont jamais le même dessin", () => {
    const drawings = EVOLUTION_IDS.map((id) => drawn(EVOLUTION_GLYPHS[id]));
    expect(new Set(drawings).size).toBe(EVOLUTION_IDS.length);
  });

  it("aucune ne reprend l'icône d'une branche, d'un gène, d'un organite, d'une cellule fille ou d'un bouton", () => {
    const others = otherDrawings();
    for (const id of EVOLUTION_IDS) expect(others.has(drawn(EVOLUTION_GLYPHS[id])), id).toBe(false);
  });

  it("aucune ne reprend une seule forme d'une icône de branche (la carapace n'est qu'à l'évolution)", () => {
    const branchShapes = new Set(Object.values(BRANCH_GLYPHS).flatMap((ls) => ls.map((l) => l.d)));
    for (const id of EVOLUTION_IDS) {
      for (const layer of EVOLUTION_GLYPHS[id]) expect(branchShapes.has(layer.d), id).toBe(false);
    }
  });
});
