import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SHOW_ALL } from "../game/mapFilter";
import { MapFilterBar } from "./MapFilterBar";

const html = (inAlliance: boolean, lang: "fr" | "en" = "fr", filter = SHOW_ALL): string =>
  renderToStaticMarkup(
    createElement(MapFilterBar, { lang, inAlliance, filter, onChange: () => undefined }),
  );

describe("le bouton des calques (QV-16, sans texte depuis l'ADR 0090)", () => {
  it("fermé : sa marque dit combien de calques sont montrés, son nom le dit en entier", () => {
    expect(html(false)).toContain('aria-label="Calques · 3/3"');
    expect(html(true)).toContain('aria-label="Calques · 4/4"');
    expect(html(true, "en")).toContain('aria-label="Layers · 4/4"');
    expect(html(true)).toMatch(/data-testid="map-filter-open-mark">4\/4</);
    expect(html(false)).toContain('aria-expanded="false"');
    expect(html(false)).not.toContain('data-testid="map-filter"');
  });

  it("un calque éteint : le bouton le signale", () => {
    const shown = html(false, "fr", { ...SHOW_ALL, deposits: false });
    expect(shown).toContain('aria-label="Calques · 2/3"');
    expect(shown).toMatch(/data-testid="map-filter-open-mark">2\/3</);
    expect(html(false)).toMatch(/data-testid="map-filter-open-mark">3\/3</);
  });
});
