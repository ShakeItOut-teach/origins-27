import { createElement } from "react";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SHOW_ALL } from "../game/mapFilter";
import { CutLegend } from "./CutLegend";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";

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

type Props = ComponentProps<typeof CutLegend>;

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
      onTable: () => undefined,
      onGoTo: () => undefined,
    }),
  ];

  it("la bulle blanche s'y explique, une fois les protections ouvertes (ADR 0282)", () => {
    const told = (tier: number): string =>
      renderToStaticMarkup(createElement(CutLegend, { view: "table", lang: "fr", tier }));
    for (const view of views)
      expect(renderToStaticMarkup(view)).toContain("Une bulle blanche\u00A0: cellule protégée");
    expect(told(5)).toContain("bulle blanche");
    expect(told(4)).not.toContain("bulle blanche");
  });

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

  it("les coordonnées s'y lisent avec leur lettre, et les quatre directions sont nommées", () => {
    const ruler = (lang: "fr" | "en", view: number): string => {
      const { props } = views[view] ?? {};
      const html = renderToStaticMarkup(createElement(CutLegend, { ...props, lang } as Props));
      return /<li class="cut-legend-ruler">(.*?)<\/li>/.exec(html)?.[1] ?? "";
    };
    expect(ruler("fr", 1)).toMatch(
      />10\u00a0E<.*\(E\).*\(O\).*\(N\).*\(S\) du centre de la terre ferme/,
    );
    expect(ruler("en", 1)).toMatch(
      />10\u00a0E<.*spots.*\(E\).*\(W\).*\(N\).*\(S\) of the centre of/,
    );
    expect(ruler("fr", 0)).toBe("");
  });

  it("sur la carte, le tableau et « Aller à » y sont des boutons, leur nom écrit, dit une seule fois", () => {
    const html = renderToStaticMarkup(views[1]);
    for (const [id, name] of [
      ["map-to-table", "Voir en tableau"],
      ["coords-go-open", "Aller à…"],
    ] as const) {
      expect(html).toMatch(
        new RegExp(`<button[^>]*data-testid="${id}"[^>]*><svg.*?</svg>${name}</button>`),
      );
      expect(html.split(name)).toHaveLength(2);
      expect(html).toMatch(
        new RegExp(`<button[^>]*class="button button-quiet cut-action"[^>]*data-testid="${id}"`),
      );
    }
    expect(renderToStaticMarkup(views[0])).not.toContain('data-testid="cut-actions"');
  });

  it("leur feuille ne pose que la disposition, l'habit vient de la sorte de bouton (G-10)", () => {
    const rule = ruleOf(readSheet("../ui/CutChrome.css"), ".cut-action");
    expect(rule).toContain("display: flex");
    expect(rule).not.toMatch(/background|border|font|color|min-height|padding/);
  });

  it("avant la chasse et l'océan, aucun des deux n'existe (F-03)", () => {
    const drop = createElement(CutLegend, {
      view: "cut",
      lang: "fr",
      tier: 3,
      world: false,
      inAlliance: false,
      filter: SHOW_ALL,
      onFilter: () => undefined,
      onTable: null,
      onGoTo: null,
    });
    expect(renderToStaticMarkup(drop)).not.toContain('data-testid="cut-actions"');
  });
});
