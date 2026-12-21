import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SHOW_ALL } from "../game/mapFilter";
import { CutLegend } from "./CutLegend";

// Le « ? » rendu ouvert : on lit ce qu'il nomme.
vi.mock("../game/useLegend", () => ({
  useLegend: () => ({
    open: true,
    toggle: () => undefined,
    id: "legende",
    button: { current: null },
    panel: { current: null },
  }),
}));

/** Les lignes du « ? » ouvert. */
function lines(html: string): string[] {
  return [...html.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map((found) => found[1] ?? "");
}

describe("le « ? » de la carte", () => {
  const sides = ["Le monde", "Les espèces humaines", "Vos alliés"];
  const views = [
    createElement(CutLegend, { view: "table", lang: "fr", tier: 99 }),
    createElement(CutLegend, {
      view: "cut",
      lang: "fr",
      tier: 99,
      world: true,
      inAlliance: true,
      filter: SHOW_ALL,
      onFilter: () => undefined,
    }),
  ];

  it("chaque camp n'y a que sa forme, jamais une icône au trait (G-01, G-57)", () => {
    for (const view of views) {
      const all = lines(renderToStaticMarkup(view));
      for (const name of sides) {
        const line = all.find((found) => found.endsWith(name));
        expect(line).toMatch(/^<i[^>]*data-testid="cut-side-shape"[^>]*><\/i>/);
        expect(line).not.toContain("data-icon=");
      }
    }
  });
});
