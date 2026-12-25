import { CHEAT } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MUSIC_LICENCE_URL, MUSIC_SOURCE_URL } from "../game/config";
import { LegalPanel } from "./LegalPanel";

/**
 * La page de confidentialité dit au joueur que le jeu garde une marque brouillée de son adresse
 * IP, et combien de temps (tâche R-142b, ADR 0054, section 5) : la durée lue dans data, jamais
 * un « {days} » resté tel quel.
 */
describe("la page de confidentialité", () => {
  it("en français, la partie « Contre la triche » dit la durée de garde", () => {
    const html = renderToStaticMarkup(createElement(LegalPanel, { lang: "fr" }));
    expect(html).toContain(">Contre la triche</h3>");
    expect(html).toContain("marque brouillée de votre adresse IP");
    expect(html).toContain(`au bout de ${String(CHEAT.markDays)} jours`);
    expect(html).not.toContain("{days}");
  });

  it("en anglais aussi", () => {
    const html = renderToStaticMarkup(createElement(LegalPanel, { lang: "en" }));
    expect(html).toContain(">Against cheating</h3>");
    expect(html).toContain(`${String(CHEAT.markDays)} days`);
    expect(html).not.toContain("{days}");
  });

  it("le crédit de la musique y est, dans les deux langues", () => {
    for (const lang of ["fr", "en"] as const) {
      const html = renderToStaticMarkup(createElement(LegalPanel, { lang }));
      for (const said of ["Underwater Exploration", "tcarisland", "CC BY 4.0"])
        expect(html).toContain(said);
      expect(html).toContain(`href="${MUSIC_SOURCE_URL}"`);
      expect(html).toContain(`href="${MUSIC_LICENCE_URL}"`);
    }
  });

  it("le lien Discord porte noopener noreferrer (F-20)", () => {
    const html = renderToStaticMarkup(createElement(LegalPanel, { lang: "fr" }));
    expect(html).toContain('rel="noopener noreferrer"');
  });
});
