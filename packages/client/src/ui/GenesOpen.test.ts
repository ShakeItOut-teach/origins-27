import { MUTATION_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Lang } from "../game/text";
import { GenesOpen, GenesOpenSheet } from "./GenesOpen";

const nothing = (): void => undefined;
const sheet = (lang: Lang = "fr"): string =>
  renderToStaticMarkup(createElement(GenesOpenSheet, { lang, onGo: nothing, onClose: nothing }));

describe("la fenêtre qui annonce les gènes (ADR 0162)", () => {
  it("annonce la page et mène à elle, d'un seul bouton", () => {
    const html = sheet();
    expect(html).toContain('data-testid="genes-open"');
    expect(html).toContain("Gènes débloqués");
    expect(html).toMatch(/data-testid="genes-open-go"[^>]*>Voir les gènes</);
    expect(html.match(/class="button/g)).toHaveLength(1);
    expect(sheet("en")).toContain("See the genes");
  });

  it("ne propose ni ne nomme aucun gène, ni prix, ni confirmation", () => {
    const html = sheet();
    for (const id of MUTATION_IDS) expect(html).not.toContain(id);
    expect(html).not.toContain("aria-pressed");
    expect(html).not.toContain("mutation-take");
    expect(html).not.toContain("genes-price");
  });

  it("se ferme par la croix et par le voile (G-17)", () => {
    const html = sheet();
    expect(html).toContain('data-testid="glyph-close"');
    expect(html).toContain('data-testid="dialog-backdrop"');
  });

  it("ne passe jamais devant avant d'avoir vu l'écran libre (G-18)", () => {
    expect(
      renderToStaticMarkup(createElement(GenesOpen, { lang: "fr", season: 0, onGo: nothing })),
    ).toBe("");
  });
});
