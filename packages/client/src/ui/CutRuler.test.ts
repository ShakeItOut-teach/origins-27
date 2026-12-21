import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { rulerTicks } from "../game/cutZoom";
import { CutRuler } from "./CutRuler";

describe("la règle de la coupe lit elle-même le défilement (F-16)", () => {
  it("sans cadre encore posé, elle part du coin : la coupe ne lui passe plus la position", () => {
    const view = { width: 800, height: 600 };
    const you = { x: 1200, y: 300 };
    const k = 24;
    const html = renderToStaticMarkup(createElement(CutRuler, { view, scroller: null, you, k }));
    const shown = rulerTicks(-you.x / k, view.width / k, k).filter(
      (tick) => tick.at * view.width > 190,
    );
    expect(shown.length).toBeGreaterThan(0);
    expect(html.match(/data-testid="cut-ruler-across"/g)?.length).toBe(shown.length);
    for (const tick of shown) expect(html).toContain(`>${String(tick.value)}</span>`);
  });
});
