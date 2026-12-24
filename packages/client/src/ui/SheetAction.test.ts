import { MICRO, createPlayer } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CostLine } from "./CostLine";
import { SheetAction } from "./SheetAction";

/**
 * Le bouton d'une fiche d'organite et son prix, réunis en bas de la fiche (demande du
 * propriétaire du 09/12/2026 : voir « sans défiler » le bouton « améliorer ainsi que son coût »).
 */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const read = (path: string): string => disk.readFileSync(new URL(path, import.meta.url), "utf8");

const T0 = 1_800_000_000_000;
const state = {
  ...createPlayer(7, T0, T0),
  resources: { sugar: 100 * MICRO, bricks: 5 * MICRO, proteins: 0 },
};
const cost = { sugar: 40 * MICRO, bricks: 20 * MICRO, proteins: 0 };

const render = (over: Partial<Parameters<typeof SheetAction>[0]> = {}): string =>
  renderToStaticMarkup(
    createElement(SheetAction, {
      state,
      lang: "fr",
      cost,
      durationMs: 90_000,
      label: "Améliorer",
      disabled: false,
      onAct: () => undefined,
      ...over,
    }),
  );

/** Ce que dit le court rappel de ce qui manque, dans le bloc du bas. */
const briefOf = (html: string): string =>
  new RegExp('data-testid="missing-brief">(.*?)</p>').exec(html)?.[1] ?? "";

describe("le bouton d'une fiche et son prix, ensemble", () => {
  it("le prix, la durée et le bouton sont dans le même bloc, le bouton en dernier", () => {
    const html = render();
    expect(html).toMatch(/^<div[^>]*data-testid="sheet-action-bar"/);
    expect(html).toContain('data-testid="sheet-cost-sugar"');
    expect(html).toContain('data-testid="sheet-cost-time"');
    expect(html.indexOf('data-testid="sheet-cost-time"')).toBeLessThan(
      html.indexOf('data-testid="sheet-action"'),
    );
    expect(html).toMatch(/data-testid="sheet-action"[^>]*>Améliorer</);
  });

  it("seules les ressources payées sont montrées", () => {
    expect(render()).not.toContain('data-testid="sheet-cost-proteins"');
  });

  it("un bouton éteint dit, dans le bloc, ce qui manque et combien (F-03)", () => {
    const html = render({ disabled: true });
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*data-testid="sheet-action"/);
    const brief = briefOf(html);
    expect(brief).toContain("Il manque");
    // 5 briques sur 20 : il en manque 15 ; le sucre est payé, il n'est pas cité.
    expect(brief).toMatch(/data-testid="missing-bricks".*15/);
    expect(brief).not.toContain("missing-sugar");
    expect(html.indexOf("missing-brief")).toBeLessThan(html.indexOf('data-testid="sheet-action"'));
  });

  it("le court rappel ne garde que les quantités : l'explication reste au-dessus", () => {
    expect(briefOf(render({ disabled: true }))).not.toContain("<small");
  });

  it("collé en bas par défaut ; à la suite du reste si on le demande", () => {
    expect(render()).toMatch(/^<div class="sheet-action is-pinned"/);
    expect(render({ pinned: false })).toMatch(/^<div class="sheet-action"/);
  });

  it("la barre collée passe sous l'en-tête de la fiche", () => {
    const pinned = /\.sheet-action\.is-pinned \{([^}]*)\}/.exec(read("./SheetAction.css"))?.[1];
    expect(pinned).toContain("position: sticky");
    expect(pinned).not.toContain("z-index");
    const head = /\.organelle-sheet > \.sheet-head \{([^}]*)\}/.exec(read("./OrganelleSheet.css"));
    expect(head?.[1]).toContain("z-index: var(--layer-sheet-head)");
  });

  it("la barre collée ne couvre pas le « ? » : rien ne la suit dans la fiche", () => {
    const app = read("../App.tsx");
    const after = app.slice(app.lastIndexOf("{offer}"));
    expect(after.slice(0, after.indexOf("</Dialog>"))).not.toMatch(/<[A-Z]/);
  });

  it("au Centrosome (non collé), Entrée ne vise pas Améliorer", () => {
    expect(render()).toContain("data-enter");
    expect(render({ pinned: false })).not.toContain("data-enter");
  });

  it("rien ne manque : pas de rappel", () => {
    const rich = { ...state, resources: { sugar: 100 * MICRO, bricks: 100 * MICRO, proteins: 0 } };
    expect(render({ state: rich })).not.toContain("missing-brief");
  });
});

describe("une ligne de prix", () => {
  it("par défaut, toutes les ressources ; sans les gratuites si on le demande", () => {
    const line = (paidOnly: boolean) =>
      renderToStaticMarkup(
        createElement(CostLine, { state, cost, lang: "fr", testId: "price", paidOnly }),
      );
    expect(line(false).match(/data-testid="price-/g)?.length).toBe(3);
    expect(line(true).match(/data-testid="price-/g)?.length).toBe(2);
    expect(line(true)).not.toContain("price-proteins");
  });
});
