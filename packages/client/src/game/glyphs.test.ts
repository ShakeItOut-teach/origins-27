import { describe, expect, it } from "vitest";
import { ALLIANCE_GLYPH, engraved, rubricGlyph, SCREEN_GLYPHS, TAB_GLYPHS } from "./glyphs";
import { TABS } from "./tabs";
import type { Rubric } from "./tabs";

/** Toutes les rubriques des onglets (game/tabs.ts, `Rubrics`). */
const RUBRICS: readonly Rubric[] = [
  "slide",
  "chart",
  "events",
  "calendar",
  "cell",
  "troops",
  "genes",
  "companion",
  "chests",
  "collection",
  "stock",
  "contest",
  "rivals",
  "defense",
  "reports",
  "power",
  "gazette",
  "species",
  "apex",
  "museum",
  "news",
  "help",
  "techs",
  "shop",
  "politics",
  "chat",
];

describe("les icônes gravées des boutons (ADR 0089)", () => {
  it("dessine chaque onglet, chaque rubrique, l'océan et chaque bouton du haut", () => {
    const all = [
      ...TABS.map((tab) => TAB_GLYPHS[tab]),
      ...RUBRICS.filter(engraved).map((rubric) => rubricGlyph(rubric, false).layers),
      rubricGlyph("chart", true).layers,
      ...Object.values(SCREEN_GLYPHS),
      ALLIANCE_GLYPH,
    ];
    // La langue et les vrais mots sont partis dans le menu du compte (ADR 0098) : six boutons du
    // haut, la croix qui ferme une fenêtre (ADR 0101) et le cadenas de ce qui est fermé (G-07).
    // Cinq onglets et vingt-six rubriques, la lame comprise (les coffres et la collection des
    // héros ; l’équipe est en haut de l’onglet, sans rubrique à elle, ADR 0139), plus le bouton
    // de l’alliance (ADR 0134).
    expect(all).toHaveLength(5 + 26 + 1 + 8 + 1);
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

  it("change la goutte en océan quand la carte du monde s'ouvre", () => {
    expect(rubricGlyph("chart", true).name).toBe("rubric-ocean");
    expect(rubricGlyph("chart", false).name).toBe("rubric-chart");
    expect(rubricGlyph("events", true).name).toBe("rubric-events");
  });
});
