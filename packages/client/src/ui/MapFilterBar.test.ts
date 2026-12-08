import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SHOW_ALL } from "../game/mapFilter";
import { MapFilterBar } from "./MapFilterBar";

const html = (inAlliance: boolean, lang: "fr" | "en" = "fr", filter = SHOW_ALL): string =>
  renderToStaticMarkup(
    createElement(MapFilterBar, { lang, inAlliance, filter, onChange: () => undefined }),
  );

describe("la pastille des calques (QV-16)", () => {
  it("fermée : elle dit combien de calques sont montrés", () => {
    expect(html(false)).toContain("Calques · 3/3");
    expect(html(true)).toContain("Calques · 4/4");
    expect(html(true, "en")).toContain("Layers · 4/4");
    expect(html(false)).toContain('aria-expanded="false"');
    expect(html(false)).not.toContain('data-testid="map-filter"');
  });

  it("un calque éteint : la pastille le signale", () => {
    const shown = html(false, "fr", { ...SHOW_ALL, deposits: false });
    expect(shown).toContain("Calques · 2/3");
    expect(shown).toContain("is-on");
    expect(html(false)).not.toContain("is-on");
  });
});
