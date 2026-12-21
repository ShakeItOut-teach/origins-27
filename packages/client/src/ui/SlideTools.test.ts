import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SLIDE_LOOK_DEFAULT } from "../game/slideLook";
import type { SlidePanel } from "../game/nucleusMenu";
import { PigmentPicker } from "./PigmentPicker";
import { SlideTools } from "./SlideTools";

const noop = (): void => undefined;

const render = (panel: SlidePanel): string =>
  renderToStaticMarkup(
    createElement(SlideTools, {
      lang: "fr",
      look: SLIDE_LOOK_DEFAULT,
      panel,
      picked: null,
      onLook: noop,
      onClose: noop,
      Picker: PigmentPicker,
    }),
  );

/** Les réglages ouverts depuis le menu du noyau (ADR 0137) : la bonne phrase, la croix qui ferme. */
describe("les réglages de la lame", () => {
  it("le fond : sa phrase et la croix", () => {
    const html = render("stain");
    expect(html).toContain("Le fond de la lame");
    expect(html).not.toContain("Touchez un organite");
    expect(html).toContain('aria-label="Fermer"');
  });

  it("les couleurs : la phrase qui dit de toucher un organite, et la croix", () => {
    const html = render("colors");
    expect(html).toContain("Touchez un organite pour changer sa couleur.");
    expect(html).not.toContain("Le fond de la lame");
    expect(html).toContain('aria-label="Fermer"');
  });
});
