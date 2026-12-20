import { createPlayer, DAY_MS, playerCell } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { planeFrame } from "../game/cutLayout";
import { ICON_NAMES, SIDE_NAMES } from "../game/cutIcons";
import { SHOW_ALL, toggleLayer } from "../game/mapFilter";
import { translate } from "../game/text";
import { CutLegend } from "./CutLegend";
import { CutMarks } from "./CutMarks";

/** Les outils de la coupe repris de l'ancienne carte (ADR 0143) : calques, case marquée. */
const SEASON = 1_800_000_000_000;
const state = {
  ...createPlayer(7, SEASON, SEASON + 5 * DAY_MS, { worldSeed: 27, slot: 4 }),
  tier: 9,
};
const frame = planeFrame(playerCell(state), state.zone, true);
const marks = (onMove: ((cell: { x: number; y: number }) => void) | null): string =>
  renderToStaticMarkup(
    createElement(CutMarks, {
      frame,
      k: 26,
      level: "near",
      state,
      lang: "fr",
      waters: [],
      move: null,
      mark: { x: 12, y: -40 },
      onMove,
    }),
  );

describe("les calques, dans la légende", () => {
  const legend = (world: boolean, filter = SHOW_ALL): string =>
    renderToStaticMarkup(
      createElement(CutLegend, {
        lang: "fr",
        world,
        inAlliance: false,
        filter,
        onFilter: () => undefined,
      }),
    );

  it("tout montré, la légende fermée ne dit rien de plus que ses pastilles", () => {
    expect(legend(true)).not.toContain("map-filter-mark");
  });

  it("un calque éteint se lit sur la légende fermée : combien sont montrés", () => {
    const html = legend(true, toggleLayer(SHOW_ALL, "rivals"));
    expect(html).toContain('data-testid="map-filter-mark"');
    expect(html).toContain("2/3");
  });

  it("avant l'océan, pas de calque", () => {
    expect(legend(false, toggleLayer(SHOW_ALL, "rivals"))).not.toContain("map-filter-mark");
  });
});

describe("le « ? » de la carte (règle du propriétaire du 20/12/2026)", () => {
  it("fermé, c'est un point d'interrogation, nommé à voix haute", () => {
    const html = renderToStaticMarkup(
      createElement(CutLegend, {
        lang: "fr",
        world: true,
        inAlliance: false,
        filter: SHOW_ALL,
        onFilter: () => undefined,
      }),
    );
    expect(html).toContain('data-icon="help"');
    expect(html).toContain('aria-label="Légende"');
    expect(html).not.toContain(">Légende<");
  });

  it("chaque icône a son nom, et deux noms n'ont jamais le même dessin (G-04)", () => {
    const all = [...SIDE_NAMES, ...ICON_NAMES];
    expect(new Set(all.map((entry) => entry.icon)).size).toBe(all.length);
    expect(new Set(all.map((entry) => entry.name)).size).toBe(all.length);
    for (const entry of all) expect(translate("en", entry.name)).not.toBe(entry.name);
  });
});

describe("la case marquée", () => {
  it("quand on peut déménager, elle se touche : « Se déplacer ici » et ses coordonnées", () => {
    const html = marks(() => undefined);
    expect(html).toContain("<button");
    expect(html).toContain("Se déplacer ici");
    expect(html).toContain("12 E");
  });

  it("sinon, elle n'est qu'une marque, avec ses coordonnées", () => {
    const html = marks(null);
    expect(html).not.toContain("<button");
    expect(html).toContain('data-testid="cut-mark"');
  });
});
