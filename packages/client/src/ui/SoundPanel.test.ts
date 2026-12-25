import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MUSIC_LICENCE_URL, MUSIC_SOURCE_URL } from "../game/config";
import { SoundCredit } from "./SoundPanel";

/**
 * La licence CC BY de la musique (ADR 0076) demande de citer l'auteur, la licence et ce qui a
 * été modifié : la fiche « Son » le dit, dans les deux langues, avec le morceau et la licence.
 */
describe("le crédit de la musique", () => {
  for (const [lang, changed, film] of [
    ["fr", "Retravaillée pour le jeu", "Pour le film de l’arrivée"],
    ["en", "Reworked for the game", "For the arrival film"],
  ] as const) {
    it(`en ${lang} : l'auteur, la licence, les changements, les deux liens`, () => {
      const html = renderToStaticMarkup(createElement(SoundCredit, { lang }));
      expect(html).toContain("Underwater Exploration");
      expect(html).toContain("tcarisland");
      expect(html).toContain("CC BY 4.0");
      expect(html).toContain(changed);
      expect(html).toContain(film);
      expect(html).toContain(`href="${MUSIC_SOURCE_URL}"`);
      expect(html).toContain(`href="${MUSIC_LICENCE_URL}"`);
      expect(html.match(/rel="noopener noreferrer"/g)).toHaveLength(2);
      // Le chevron au trait, plus la flèche tapée au clavier (G-03).
      expect(html.match(/class="line-icon go-mark"/g)).toHaveLength(2);
      expect(html).not.toContain("→");
    });
  }
});
