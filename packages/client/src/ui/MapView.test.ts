import { createPlayer } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MapView } from "./MapView";

/** La goutte d'un joueur, au palier demandé. */
const drop = (options: { hidden?: boolean; lang?: "fr" | "en" } = {}): string =>
  renderToStaticMarkup(
    createElement(MapView, {
      hidden: options.hidden ?? false,
      state: { ...createPlayer(7, 0, 1000), tier: 2 },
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
});
