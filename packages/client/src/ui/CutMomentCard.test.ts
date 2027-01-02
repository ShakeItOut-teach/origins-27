import { BALANCE } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { formatFactor } from "../game/cutText";
import { fillText, translate } from "../game/text";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";
import { CutMomentCard } from "./CutMomentCard";
import { state } from "./mapView.fixture";

const noop = (): void => undefined;

describe("l'océan annoncé", () => {
  it("la terre ferme est au centre de la carte, comme dans la vue qui s'ouvre", () => {
    for (const [lang, center, top] of [
      ["fr", "au centre de la carte, la terre ferme", "tout en haut"],
      ["en", "at the centre of the map, dry land", "at the very top"],
    ] as const) {
      const html = renderToStaticMarkup(
        createElement(CutMomentCard, {
          state,
          lang,
          moment: { type: "ocean" },
          onClose: noop,
          onHome: noop,
        }),
      );
      expect(html).toContain(center);
      expect(html).not.toContain(top);
    }
  });
});

describe("votre cellule, le jour où la carte change", () => {
  it("montre sa vraie cellule, la même que sur la carte, et non son portrait (ADR 0281)", () => {
    const worn = {
      ...state,
      zone: 1,
      portrait: { figure: "heros-megalodon", water: "cobalt", outline: "cilia" } as const,
    };
    for (const moment of [{ type: "ocean" }, { type: "ascent", from: 0, to: 1 }] as const) {
      const html = renderToStaticMarkup(
        createElement(CutMomentCard, {
          state: worn,
          lang: "fr",
          moment,
          onClose: noop,
          onHome: noop,
        }),
      );
      expect(html, moment.type).toMatch(/cut-moment-cell"[^>]*><canvas/);
      expect(html, moment.type).not.toContain("/portrait/");
    }
  });
});

describe("l'anneau de sa cellule (ADR 0281)", () => {
  it("a la même épaisseur dans la fenêtre que sur la carte", () => {
    const line = "border: 2.5px solid transparent";
    expect(ruleOf(readSheet("../ui/CutMomentCard.css"), ".cut-moment-cell")).toContain(line);
    expect(ruleOf(readSheet("../ui/MapView.css"), ".map-home-ring")).toContain(line);
  });
});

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
