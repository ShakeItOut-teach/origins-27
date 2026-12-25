import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Glyph } from "./Glyph";
import { GRAVING, WASH_TOKEN } from "../game/engrave";
import { ALLIANCE_GLYPH } from "../game/glyphs";
import { readSheet, readTokens, ruleOf } from "../game/tokenSheet.fixture";

describe("les icônes gravées, sans texte (ADR 0089)", () => {
  it("ne dit rien au lecteur d'écran : c'est le bouton qui a un nom", () => {
    const html = renderToStaticMarkup(
      createElement(Glyph, { name: "rubric-alliance", layers: ALLIANCE_GLYPH }),
    );
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toMatch(/<text|<title/);
  });

  it("donne à chaque dessin ses propres découpes, même deux fois la même icône", () => {
    const one = createElement(Glyph, { name: "rubric-alliance", layers: ALLIANCE_GLYPH });
    const html = renderToStaticMarkup(createElement("div", null, one, one));
    const ids = [...html.matchAll(/<clipPath id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(1);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("garde l'ombre, le papier et le contour de chaque forme, dans l'ordre du graveur", () => {
    const html = renderToStaticMarkup(
      createElement(Glyph, { name: "rubric-alliance", layers: ALLIANCE_GLYPH }),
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

  it("la carte et les icônes ont la même gravure", () => {
    const glyph = readSheet("../ui/Glyph.css");
    const { value } = readTokens();
    const said = (rule: string, name: string): string =>
      new RegExp(`${name}: ([^;]+);`).exec(ruleOf(glyph, rule))?.[1] ?? "";
    expect(Number(said(".glyph-hatch", "stroke-width"))).toBe(GRAVING.hatch);
    expect(Number(said(".glyph-hatch", "opacity"))).toBe(GRAVING.hatchAlpha);
    expect(Number(said(".glyph-stipple", "stroke-width"))).toBe(GRAVING.stipple);
    expect(Number(said(".glyph", "--glyph-wash-opacity"))).toBe(GRAVING.washAlpha);
    for (const [wash, token] of Object.entries(WASH_TOKEN)) {
      const [, former = ""] = /var\((--[a-z-]+)\)/.exec(said(".glyph", `--glyph-${wash}`)) ?? [];
      expect(value(former)).toBe(value(token));
    }
  });
});
