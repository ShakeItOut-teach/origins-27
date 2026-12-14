import { DAY_MS, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { DRILL_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { DrillDetail } from "./DrillDetail";
import { DrillPanel } from "./DrillPanel";

/**
 * La recherche militaire (demande du propriétaire du 09/12/2026) : « on a besoin de savoir ce
 * qu'est le petit pouvoir » ; pas de phrase générale sur le prix, qui se voit déjà.
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 12 * DAY_MS;

function player(): PlayerState {
  return { ...createPlayer(7, SEASON, NOW, { worldSeed: 3, slot: 4 }), tier: 8 };
}

const noop = (): undefined => undefined;

describe("la recherche militaire", () => {
  it("chaque pouvoir dit ce qu'il fait, en français comme en anglais", () => {
    for (const lang of ["fr", "en"] as const satisfies readonly Lang[]) {
      for (const id of DRILL_IDS) {
        const html = renderToStaticMarkup(
          createElement(DrillDetail, {
            state: player(),
            lang,
            id,
            onOrder: noop,
            onOpenStore: noop,
          }),
        );
        const what = translate(lang, `drill.${id}.text`);
        expect(what.length).toBeGreaterThan(10);
        expect(html).toContain(`data-testid="drill-what">${what}</p>`);
      }
    }
  });

  it("aucun nom d'organite : la phrase vaut en mots simples comme en vrais termes", () => {
    const names = ["fr", "en"].flatMap((lang) =>
      [false, true].map((real) =>
        translate(lang === "fr" ? "fr" : "en", "organelle.nursery.name", real),
      ),
    );
    for (const lang of ["fr", "en"] as const satisfies readonly Lang[]) {
      for (const real of [false, true]) {
        for (const id of DRILL_IDS) {
          const what = translate(lang, `drill.${id}.text`, real);
          for (const name of names) expect(what).not.toContain(name);
        }
      }
    }
  });

  it("plus de phrase générale sur le prix qui double", () => {
    const html = renderToStaticMarkup(
      createElement(DrillPanel, {
        state: player(),
        lang: "fr",
        onOrder: noop,
        onOpenStore: noop,
      }),
    );
    expect(html).not.toContain("double");
    expect(html).not.toContain("sheet-role");
  });

  it("sa fiche suit l'arbre, sans se coller en bas : les niveaux des cellules filles sont au-dessus", () => {
    const html = renderToStaticMarkup(
      createElement(DrillDetail, {
        state: player(),
        lang: "fr",
        id: DRILL_IDS[0],
        onOrder: noop,
        onOpenStore: noop,
      }),
    );
    expect(html).toContain('<section class="tree-detail" data-testid="drill-detail"');
  });
});
