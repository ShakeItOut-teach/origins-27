import { createPlayer } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ResourceSheet } from "./ResourceSheet";

const state = { ...createPlayer(1, 0, 1000), tier: 4 };
const html = (id: "sugar" | "proteins"): string =>
  renderToStaticMarkup(
    createElement(ResourceSheet, { state, lang: "fr", id, onClose: () => undefined }),
  );

describe("la fiche d'une ressource, touchée dans la barre du haut", () => {
  it("dit ce qu'on a, ce que la réserve garde, ce qui en donne et où en trouver", () => {
    const sugar = html("sugar");
    expect(sugar).toContain('data-testid="resource-stock"');
    expect(sugar).toContain("Votre réserve en garde au plus");
    expect(sugar).toContain('data-testid="resource-makers"');
    expect(sugar).toContain('data-testid="resource-keepers"');
    expect(sugar).toContain("Touchez votre cellule");
  });

  it("dit, pour les protéines, la chasse et les gisements (les carcasses)", () => {
    const proteins = html("proteins");
    expect(proteins).toContain("chassez les proies");
    expect(proteins).toContain("gisements");
  });

  it("ne nomme pas les défis ni les ligues, qui ne sont pas encore ouverts au palier 4", () => {
    const sugar = html("sugar");
    expect(sugar).toContain("coffres");
    expect(sugar).not.toContain("ligue");
    expect(sugar).not.toContain("défi");
  });
});
