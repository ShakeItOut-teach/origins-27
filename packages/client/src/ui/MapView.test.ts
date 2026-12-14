import { createPlayer } from "@o27/core";
import { UNLOCKS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MapView } from "./MapView";

/** Le palier où la récolte automatique s'ouvre : celui de son ordre dans la table de déblocage. */
const AUTO_TIER = UNLOCKS.find((unlock) => unlock.orders.includes("setAutoHarvest"))?.tier ?? 0;

/** La goutte d'un joueur, au palier demandé. */
const drop = (options: { hidden?: boolean; lang?: "fr" | "en"; tier?: number } = {}): string =>
  renderToStaticMarkup(
    createElement(MapView, {
      hidden: options.hidden ?? false,
      state: { ...createPlayer(7, 0, 1000), tier: options.tier ?? 2 },
      hue: 0,
      lang: options.lang ?? "fr",
      showPrey: false,
      showWorld: false,
      showPredators: false,
      showEvents: false,
      onOrder: () => true,
      onOpenStore: () => undefined,
      onHome: () => undefined,
    }),
  );

describe("la goutte, à la place du microscope (demande du propriétaire, 13/12/2026)", () => {
  it("porte sa légende de figure, comme la cellule : « Fig. 2. — »", () => {
    expect(drop()).toContain("Fig. 2. — Vue dans une goutte de notre environnement proche.");
    expect(drop({ lang: "en" })).toContain("Fig. 2. — Seen in a drop of our nearby waters.");
  });

  it("sa légende s'efface avec elle quand on regarde la cellule", () => {
    expect(drop({ hidden: true })).not.toContain("Fig. 2.");
  });

  it("la récolte automatique est un bouton gravé de la goutte à son palier, pas avant (règle F-03)", () => {
    expect(AUTO_TIER).toBeGreaterThan(1);
    expect(drop({ tier: AUTO_TIER })).toMatch(
      /aria-pressed="false"[^>]*data-testid="auto-harvest"/,
    );
    expect(drop({ tier: AUTO_TIER - 1 })).not.toContain('data-testid="auto-harvest"');
    // Quand on regarde la cellule, la goutte et son bouton restent en place, cachés.
    expect(drop({ tier: AUTO_TIER, hidden: true })).toMatch(
      /<section[^>]*hidden=""[^>]*>.*data-testid="auto-harvest"/s,
    );
  });
});
