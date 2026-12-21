import { createPlayer, DAY_MS } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CUT_MENU_LABELS, cutMenuEntries } from "../game/cutMenu";
import type { CutView } from "../game/cutMemory";
import { translate } from "../game/text";
import { CutMenu } from "./CutMenu";

const SEASON = 1_800_000_000_000;
const state = {
  ...createPlayer(7, SEASON, SEASON + 5 * DAY_MS, { worldSeed: 27, slot: 4 }),
  tier: 9,
};

const menu = (view: CutView): string =>
  renderToStaticMarkup(
    createElement(CutMenu, {
      lang: "fr",
      state,
      view,
      anchor: {} as HTMLElement,
      onChoose: () => undefined,
      onClose: () => undefined,
    }),
  );

/** Le menu de la carte (ADR 0143) : un menu de boutons ronds, chacun nommé à voix haute. */
describe("le menu de la carte", () => {
  it("un rôle menu, son nom, et un bouton nommé par entrée (F-11)", () => {
    for (const view of ["cut", "table"] as const) {
      const html = menu(view);
      const entries = cutMenuEntries(state, view);
      expect(html).toContain('role="menu"');
      expect(html).toContain(`aria-label="${translate("fr", "cut.menu")}"`);
      expect(html.match(/role="menuitem"/g)).toHaveLength(entries.length);
      // Chaque entrée est un bouton icône (G-10), lu par sa sorte et non par sa classe.
      expect(html.match(/data-kind="icon"/g)).toHaveLength(entries.length);
      for (const entry of entries) {
        expect(html).toContain(`aria-label="${translate("fr", CUT_MENU_LABELS[entry])}"`);
        expect(html).toContain(`data-testid="cut-menu-${entry}"`);
      }
    }
  });
});
