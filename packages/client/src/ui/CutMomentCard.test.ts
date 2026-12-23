import { BALANCE } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { formatFactor } from "../game/cutText";
import { fillText, translate } from "../game/text";
import { CutMomentCard } from "./CutMomentCard";
import { state } from "./mapView.fixture";

const noop = (): void => undefined;

describe("la remontée mise en scène", () => {
  it("la zone nommée, sa richesse et sa garde en icônes, deux boutons ronds, une croix", () => {
    const html = renderToStaticMarkup(
      createElement(CutMomentCard, {
        state: { ...state, zone: 1 },
        lang: "fr",
        moment: { type: "ascent", from: 0, to: 1 },
        onClose: noop,
        onHome: noop,
      }),
    );
    expect(html).toContain('data-icon="rise"');
    expect(html).toContain('data-icon="rich"');
    expect(html).toContain('data-icon="defense"');
    expect(html).toContain('aria-label="Explorer la zone"');
    expect(html).not.toContain(">Explorer la zone<");
    expect(html).toContain('data-testid="glyph-close"');
    const rich = formatFactor(BALANCE.ocean.zones[1]?.richPercent ?? 100, "fr");
    expect(html).toContain(
      `<b aria-hidden="true">${fillText(translate("fr", "cut.times"), { n: rich })}</b>`,
    );
    expect(html).toContain(`>${fillText(translate("fr", "cut.ascentRich"), { r: rich })}</span>`);
  });
});
