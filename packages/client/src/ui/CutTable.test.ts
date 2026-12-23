import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CutTable } from "./CutTable";
import { state } from "./mapView.fixture";

const noop = (): void => undefined;
const count = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;
const table = (player: PlayerState = state, sort: "trip" | "guard" = "trip"): string =>
  renderToStaticMarkup(
    createElement(CutTable, {
      state: player,
      lang: "fr",
      show: { prey: true, world: true, predators: true },
      sort,
      onSort: noop,
      onOpen: noop,
      onBack: noop,
    }),
  );

describe("la carte en tableau", () => {
  it("une ligne par cible, sa couleur doublée de la forme de son camp, le verdict en icône", () => {
    const html = table();
    expect(count(html, /data-testid="cut-row-/g)).toBeGreaterThan(10);
    expect(html).toContain('data-testid="cut-side-shape" data-side="pve"');
    expect(html).not.toMatch(/data-icon="(wild|rival)"/);
    expect(html).toMatch(/data-icon="(harvest|won|beaten|maybe)"/);
    expect(html).toContain('aria-label="Trajet"');
    expect(html).toMatch(/aria-label="[^"]*Le monde[^"]*"/);
    expect(html).not.toContain(">Trajet<");
    expect(html).not.toMatch(/>(récolte|victoire prévue|trop forte|incertain)</);
  });

  it("ses gravures ne se chargent qu'une fois le tableau montré, sans bloquer l'écran (F-15)", () => {
    const images = table().match(/<img [^>]*>/g) ?? [];
    expect(images.length).toBeGreaterThan(0);
    for (const image of images) {
      expect(image).toContain('loading="lazy"');
      expect(image).toContain('decoding="async"');
    }
  });

  it("avant la chasse, aucune garde : ni tri par garde ni son icône (F-03)", () => {
    const before = table({ ...state, tier: 3 }, "guard");
    expect(before).not.toContain('aria-label="Garde"');
    expect(before).not.toContain('data-icon="defense"');
    expect(before).not.toContain('aria-label="Trier"');
    const after = table({ ...state, tier: 4 });
    expect(after).toContain('aria-label="Trajet"');
    expect(after).toContain('aria-label="Garde"');
    expect(after).toContain('data-icon="defense"');
  });

  it("un « ? » nomme les icônes du tableau, sans les calques de l'océan (G-60)", () => {
    const html = table();
    expect(html).toContain('data-testid="cut-legend-open"');
    expect(html).not.toContain('data-testid="map-filter-mark"');
  });

  it("un bouton visible ramène à la carte, sans menu caché (G-19)", () => {
    const html = table();
    expect(html).toMatch(/aria-label="[^"]+"[^>]*data-testid="cut-table-back"/);
    expect(html).not.toContain("aria-haspopup");
  });
});
