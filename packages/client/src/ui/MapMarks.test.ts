import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MapMarks } from "./MapMarks";
import { state } from "./mapView.fixture";

const marks = (onMove: (() => void) | null): string =>
  renderToStaticMarkup(
    createElement(MapMarks, {
      state,
      lang: "fr",
      mark: { x: 12, y: -40 },
      onMove,
      onSeen: () => undefined,
    }),
  );

describe("la case marquée", () => {
  it("quand on peut déménager, elle se touche : « Se déplacer ici » et ses coordonnées", () => {
    const html = marks(() => undefined);
    expect(html).toContain("<button");
    expect(html).toContain("Se déplacer ici");
    expect(html).toContain("12\u00a0E");
  });

  it("sinon, elle n'est qu'une marque, avec ses coordonnées", () => {
    const html = marks(null);
    expect(html).not.toContain("<button");
    expect(html).toContain('data-testid="cut-mark"');
    expect(html).toContain("12\u00a0E");
  });

  it("touchable ou non, c'est la marque elle-même qui porte sa case, sans rien autour (F-16)", () => {
    for (const [tag, html] of [
      ["span", marks(null)],
      ["button", marks(() => undefined)],
    ] as const) {
      const root = /^<[^>]*>/.exec(html)?.[0] ?? "";
      expect(root).toMatch(new RegExp(`^<${tag} `));
      expect(root).toContain('style="--x:12;--y:-40"');
      expect(root).toContain('data-testid="cut-mark"');
    }
  });
});
