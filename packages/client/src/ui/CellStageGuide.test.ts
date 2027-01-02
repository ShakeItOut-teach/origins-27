import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CellSlots } from "./CellSlots";
import { CellStage } from "./CellStage";
import type { SlideLayerProps } from "./SlideLayer";
import type * as SlideParts from "./SlideParts";

const layer = vi.hoisted(() => ({ movable: null as boolean | null }));
vi.mock("./SlideParts", async (original) => ({
  ...(await original<typeof SlideParts>()),
  SlideLayer: ({ movable }: SlideLayerProps) => {
    layer.movable = movable;
    return null;
  },
}));

const noop = (): void => undefined;
const state: PlayerState = { ...createPlayer(7, 0, 1000), tier: 4 };

const stage = (on: boolean): string =>
  renderToStaticMarkup(
    createElement(CellStage, {
      state,
      lang: "fr",
      shown: true,
      guide: { on, builds: null },
      onPick: noop,
      onOpen: noop,
      onOrder: () => true,
      children: createElement(CellSlots, { state, lang: "fr", onPick: noop }),
    }),
  );

describe("l'appui long sur la cellule, pendant le guide", () => {
  beforeEach(() => {
    layer.movable = null;
  });

  it("aucun organite ne se soulève : le guide refuserait de le reposer", () => {
    stage(true);
    expect(layer.movable).toBe(false);
  });

  it("le noyau n'ouvre pas son menu", () => {
    expect(stage(true)).toContain('data-testid="slot-nucleus"');
    expect(stage(true)).not.toContain("aria-haspopup");
  });

  it("le guide fini, les deux reviennent", () => {
    expect(stage(false)).toContain('aria-haspopup="menu"');
    expect(layer.movable).toBe(true);
  });
});
