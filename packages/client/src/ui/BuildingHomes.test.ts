import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BuildingHomes } from "./BuildingHomes";

const render = (
  id: Parameters<typeof BuildingHomes>[0]["id"],
  context = { tier: 12, inAlliance: true },
): string =>
  renderToStaticMarkup(
    createElement(BuildingHomes, { id, lang: "fr", context, onGo: () => undefined }),
  );

describe("la fiche d'un bâtiment dit ce qu'il abrite, et mène à son onglet (ADR 0104)", () => {
  it("le Plasmide mène aux évolutions et aux gènes, avec l'icône de chaque rubrique", () => {
    const html = render("plasmid");
    expect(html).toContain("On y trouve");
    expect(html).toMatch(
      /data-testid="building-home-cell"[^>]*>.*Évolutions de la cellule<\/button>/,
    );
    expect(html).toMatch(/data-testid="building-home-genes"[^>]*>.*Vos gènes<\/button>/);
    expect(html).toContain('data-glyph="rubric-genes"');
    expect(html).toContain('class="link-button building-homes-link"');
  });

  it("les Jonctions mènent à l'onglet Alliance, seulement quand il existe", () => {
    expect(render("junctions")).toContain('data-testid="building-home-alliance"');
    expect(render("junctions", { tier: 12, inAlliance: false })).toBe("");
  });

  it("un bâtiment qui n'abrite rien d'un onglet ne montre rien", () => {
    expect(render("mitochondrion")).toBe("");
    expect(render("nucleus")).toBe("");
  });
});
