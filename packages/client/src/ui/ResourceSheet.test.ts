import { capacity, createPlayer } from "@o27/core";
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

  it("ne parle que des chemins ouverts : pas de gisement pour les protéines", () => {
    const proteins = html("proteins");
    expect(proteins).toContain("chassez les proies");
    expect(proteins).not.toContain("gisements");
  });
});

describe("la fiche d'une réserve pleine (5e relecture du gardien)", () => {
  it("ne promet plus de gain par minute, comme la barre des compteurs", () => {
    const making = { ...state, organelles: { ...state.organelles, mitochondrion: 3 } };
    const empty = renderToStaticMarkup(
      createElement(ResourceSheet, {
        state: making,
        lang: "fr",
        id: "sugar",
        onClose: () => undefined,
      }),
    );
    expect(empty).toContain('data-testid="resource-rate"');
    const full = {
      ...making,
      resources: { ...making.resources, sugar: capacity(making, "sugar") },
    };
    const sheet = renderToStaticMarkup(
      createElement(ResourceSheet, {
        state: full,
        lang: "fr",
        id: "sugar",
        onClose: () => undefined,
      }),
    );
    expect(sheet).toContain('data-testid="resource-full"');
    expect(sheet).not.toContain('data-testid="resource-rate"');
  });
});
