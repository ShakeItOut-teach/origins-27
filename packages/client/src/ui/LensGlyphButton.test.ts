import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LensGlyphButton } from "./LensGlyphButton";

const html = (extra: Record<string, unknown> = {}): string =>
  renderToStaticMarkup(
    createElement(LensGlyphButton, {
      glyph: "autoHarvest",
      name: "Récolte automatique",
      className: "lens-pill-right",
      testId: "auto-harvest",
      onClick: () => undefined,
      ...extra,
    }),
  );

/** Le texte que l'on voit : tout ce qui n'est ni balise ni attribut. */
const seen = (markup: string): string => markup.replace(/<[^>]*>/g, "");

describe("un bouton de la goutte ou de l'océan, sans texte (ADR 0090)", () => {
  it("montre l'icône gravée et rien d'écrit ; son nom est dit aux lecteurs d'écran", () => {
    const markup = html();
    expect(markup).toContain('aria-label="Récolte automatique"');
    expect(markup).toContain('data-testid="auto-harvest"');
    expect(markup).toContain("<svg");
    expect(seen(markup)).toBe("");
  });

  it("le nombre ou l'état se lit dans la marque du coin, et en entier pour les lecteurs", () => {
    const markup = html({ pressed: true, mark: "✓", voice: "Récolte automatique : activée" });
    expect(markup).toContain('aria-label="Récolte automatique : activée"');
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain('data-testid="auto-harvest-mark"');
    expect(seen(markup)).toBe("✓");
  });
});
