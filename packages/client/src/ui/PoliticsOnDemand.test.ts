import { createPlayer } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { translate } from "../game/text";
import { PoliticsPanel } from "./OnDemandViews";

describe("le chef de la bannière et ses guerres, chargés à la demande (F-15)", () => {
  it("l'attente se voit et se dit dans les deux langues (F-05)", () => {
    for (const lang of ["fr", "en"] as const) {
      const props = { state: createPlayer(7, 0, 0), lang, onOrder: () => true };
      const shown = renderToStaticMarkup(createElement(PoliticsPanel, props));
      expect(shown).toContain('data-testid="on-demand-wait"');
      expect(shown).toContain(translate(lang, "part.wait"));
    }
  });
});
