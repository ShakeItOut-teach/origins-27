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
        ...{ state: player(), lang: "fr", title: "Cellules filles" },
        onOrder: noop,
        onOpenStore: noop,
      }),
    );
    expect(html).not.toContain("double");
    expect(html).not.toContain("sheet-role");
  });
});

describe("ce qui empêche un pouvoir, collé à son bouton", () => {
  const act = (state: PlayerState): string =>
    renderToStaticMarkup(
      createElement(DrillDetail, {
        ...{ state, lang: "fr", id: "fury" },
        ...{ onOrder: noop, onOpenStore: noop },
      }),
    ).split('class="tree-detail-act"')[1] ?? "";
  const built = (amount: number): PlayerState => {
    const base = player();
    return {
      ...base,
      organelles: { ...base.organelles, reticulum: 3 },
      resources: { sugar: amount, bricks: amount, proteins: amount },
    };
  };

  it("trop cher : ce qui manque se lit au-dessus du prix, avec le bouton éteint", () => {
    const html = act(built(0));
    expect(html).toContain('data-testid="missing-hint"');
    expect(html.indexOf('data-testid="missing-hint"')).toBeLessThan(html.indexOf('class="costs"'));
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*data-testid="drill-buy-fury"/);
    expect(act(built(10 ** 12))).not.toContain("missing-hint");
  });

  it("sans Réticulum : le refus y est aussi, sans prix", () => {
    const html = act(player());
    expect(html).toContain('data-testid="need-reticulum"');
    expect(html).not.toContain('class="costs"');
  });
});

describe("l'arbre de la recherche militaire, hors de l'ADR 0120", () => {
  it("garde les noms écrits sur l'arbre, sans icône ni teinte de branche", () => {
    const html = renderToStaticMarkup(
      createElement(DrillPanel, {
        ...{ state: player(), lang: "fr", title: "Cellules filles" },
        ...{ onOrder: noop, onOpenStore: noop },
      }),
    );
    expect(html).not.toContain("is-compact");
    expect(html).not.toContain('data-glyph="branch-');
    expect(html).not.toContain("data-tone=");
    for (const id of DRILL_IDS) {
      expect(html).toContain(
        `class="research-tree-name"><span>${translate("fr", `drill.${id}.name`)}`,
      );
    }
  });
});
