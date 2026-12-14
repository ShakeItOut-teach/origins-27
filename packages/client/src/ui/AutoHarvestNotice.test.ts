import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AutoHarvestNotice } from "./AutoHarvestNotice";

const html = (lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(createElement(AutoHarvestNotice, { lang, onClose: () => undefined }));

/** Le texte que l'on voit : tout ce qui n'est ni balise ni attribut. */
const seen = (markup: string): string => markup.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

describe("la fenêtre de la récolte automatique dit ce qu'elle fait (ADR 0101)", () => {
  it("avec les mots du propriétaire, une case « J'ai compris » non cochée, et Fermer", () => {
    const markup = html();
    expect(markup).toContain('role="dialog"');
    expect(seen(markup)).toContain("Récolte automatique");
    expect(seen(markup)).toContain(
      "Récolte automatiquement pour vous. Attention, consomme l’énergie.",
    );
    expect(markup).toMatch(/<label[^>]*><input type="checkbox"(?![^>]*checked=)[^>]*>/);
    expect(seen(markup)).toContain("J’ai compris");
    expect(markup).toContain('data-testid="auto-harvest-notice-close"');
  });

  it("se lit en anglais", () => {
    expect(seen(html("en"))).toContain("Harvests automatically for you. Careful: it uses energy.");
    expect(seen(html("en"))).toContain("I understand");
  });
});
