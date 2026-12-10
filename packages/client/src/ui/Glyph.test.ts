import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TABS } from "../game/tabs";
import type { Rubric } from "../game/tabs";
import { Glyph } from "./Glyph";
import { rubricGlyph, SCREEN_GLYPHS, TAB_GLYPHS } from "../game/glyphs";

/** Toutes les rubriques des onglets (game/tabs.ts, `Rubrics`). */
const RUBRICS: readonly Rubric[] = [
  "chart",
  "events",
  "calendar",
  "cell",
  "troops",
  "genes",
  "companion",
  "quests",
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

describe("les icônes gravées, sans texte (ADR 0089)", () => {
  it("dessine chaque onglet, chaque rubrique, l'océan et chaque bouton du haut", () => {
    const all = [
      ...TABS.map((tab) => TAB_GLYPHS[tab]),
      ...RUBRICS.map((rubric) => rubricGlyph(rubric, false).layers),
      rubricGlyph("chart", true).layers,
      ...Object.values(SCREEN_GLYPHS),
    ];
    expect(all).toHaveLength(7 + 24 + 1 + 8);
    for (const layers of all) expect(layers.length).toBeGreaterThan(0);
  });

  it("change la goutte en océan quand la carte du monde s'ouvre", () => {
    expect(rubricGlyph("chart", true).name).toBe("rubric-ocean");
    expect(rubricGlyph("chart", false).name).toBe("rubric-chart");
    expect(rubricGlyph("events", true).name).toBe("rubric-events");
  });

  it("ne dit rien au lecteur d'écran : c'est le bouton qui a un nom", () => {
    const html = renderToStaticMarkup(
      createElement(Glyph, { name: "tab-cell", layers: TAB_GLYPHS.cell }),
    );
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toMatch(/<text|<title/);
  });

  it("donne à chaque dessin ses propres découpes, même deux fois la même icône", () => {
    const one = createElement(Glyph, { name: "tab-cell", layers: TAB_GLYPHS.cell });
    const html = renderToStaticMarkup(createElement("div", null, one, one));
    const ids = [...html.matchAll(/<clipPath id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(1);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("garde l'ombre, le papier et le contour de chaque forme, dans l'ordre du graveur", () => {
    const html = renderToStaticMarkup(
      createElement(Glyph, { name: "tab-cell", layers: TAB_GLYPHS.cell }),
    );
    const shade = html.indexOf("glyph-shade");
    const paper = html.indexOf("glyph-paper");
    const wash = html.indexOf("glyph-wash");
    const hatch = html.indexOf("glyph-hatch");
    expect(shade).toBeGreaterThan(-1);
    expect(shade).toBeLessThan(paper);
    expect(paper).toBeLessThan(wash);
    expect(wash).toBeLessThan(hatch);
  });
});
