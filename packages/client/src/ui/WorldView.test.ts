import { createPlayer } from "@o27/core";
import { UNLOCKS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WorldView } from "./WorldView";

/** Le palier où la chasse, et avec elle les protéines, s'ouvre. */
const HUNT_TIER = UNLOCKS.find((unlock) => unlock.ui.includes("hunt"))?.tier ?? 0;

const render = (tier: number): string =>
  renderToStaticMarkup(
    createElement(WorldView, {
      state: { ...createPlayer(7, 0, 1000), tier },
      hue: 0,
      lang: "fr",
      showPredators: false,
      showEvents: false,
      onBack: () => undefined,
      onOrder: () => true,
      onOpenStore: () => undefined,
    }),
  );

describe("l'océan ne montre pas ses propres compteurs (ADR 0091)", () => {
  it("avant la chasse, aucune protéine n'y paraît (règle F-03)", () => {
    expect(HUNT_TIER).toBeGreaterThan(1);
    expect(render(HUNT_TIER - 1)).not.toContain("icon-proteins");
  });

  it("la barre des compteurs, devant l'océan, suffit : il n'en a plus de seconde", () => {
    const markup = render(HUNT_TIER);
    expect(markup).not.toContain("world-hud");
    expect(markup).not.toContain("icon-energy");
  });
});
