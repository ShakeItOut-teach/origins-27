import { createPlayer } from "@o27/core";
import { UNLOCKS } from "@o27/data";
import type { TextKey } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { translate } from "../game/text";
import { Counters } from "./Counters";
import { EnergyIcon, ResourceIcon } from "./icons";
import { WorldView } from "./WorldView";

/** Le palier où la chasse, et avec elle les protéines, s'ouvre. */
const HUNT_TIER = UNLOCKS.find((unlock) => unlock.ui.includes("hunt"))?.tier ?? 0;
const player = (tier: number) => ({ ...createPlayer(7, 0, 1000), tier });

/** Les dessins tels que l'écran les rend : un renommage ne rend pas le test aveugle. */
const PROTEINS = renderToStaticMarkup(createElement(ResourceIcon, { id: "proteins" }));
const ENERGY = renderToStaticMarkup(createElement(EnergyIcon));

const ocean = (tier: number): string =>
  renderToStaticMarkup(
    createElement(WorldView, {
      state: player(tier),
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
  it("les repères se trouvent bien là où les compteurs sont montrés", () => {
    const bar = renderToStaticMarkup(
      createElement(Counters, {
        state: player(HUNT_TIER),
        lang: "fr",
        t: (key: TextKey) => translate("fr", key),
        ids: ["sugar", "proteins"],
        rates: false,
        energy: true,
        taps: [],
        wall: 0,
        fullFlash: 0,
        attack: null,
      }),
    );
    expect(PROTEINS.length).toBeGreaterThan(0);
    expect(bar).toContain(PROTEINS);
    expect(bar).toContain(ENERGY);
  });

  it("avant la chasse, aucune protéine n'y paraît (règle F-03)", () => {
    expect(HUNT_TIER).toBeGreaterThan(1);
    expect(ocean(HUNT_TIER - 1)).not.toContain(PROTEINS);
  });

  it("la barre des compteurs, devant l'océan, suffit : il n'en a plus de seconde", () => {
    const markup = ocean(HUNT_TIER);
    expect(markup).not.toContain('data-testid="world-hud"');
    expect(markup).not.toContain(ENERGY);
  });
});
