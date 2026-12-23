import type * as React from "react";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CutLame } from "./CutLame";
import { CutSheets } from "./CutSheets";
import type { CutOpen } from "./CutSheets";
import { forgetHooks, propsOf, renderHeld } from "./heldHooks.fixture";
import { CutOverlays, OceanCut } from "./OceanCut";
import { cutProps } from "./oceanCut.fixture";

vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  ...(await import("./heldHooks.fixture")).heldHooks,
}));

const map = (hidden: boolean, more: Partial<ComponentProps<typeof OceanCut>> = {}): unknown =>
  renderHeld(OceanCut.type, { ...cutProps(true, hidden), ...more });

function overlays(tree: unknown): ComponentProps<typeof CutOverlays> {
  const props = propsOf(tree, CutOverlays);
  if (props === null) throw new Error("rien à côté de la coupe");
  return props;
}

beforeEach(() => {
  forgetHooks();
});

describe("ce que la carte a ouvert, quand elle se cache (G-18)", () => {
  it("le menu de la carte se ferme quand elle se cache, et ne revient pas avec elle", () => {
    const home = {} as HTMLElement;
    propsOf(map(false), CutLame)?.onMenu(home);
    expect(overlays(map(false)).menu).toBe(home);
    expect(overlays(map(true)).menu).toBeNull();
    expect(overlays(map(false)).menu).toBeNull();
  });

  it("la Vacuole ouverte depuis une fiche de la carte ferme cette fiche : elle ne revient pas seule", () => {
    const sheets: CutOpen[] = [{ type: "rise" }, { type: "move" }];
    for (const sheet of sheets) {
      let hidden = false;
      const onOpenStore = (): void => {
        hidden = true;
      };
      overlays(map(hidden)).onOpen(sheet);
      const shown = overlays(map(hidden, { onOpenStore }));
      propsOf(CutOverlays(shown), CutSheets)?.onOpenStore();
      expect(shown.open).toBe(sheet);
      expect(hidden).toBe(true);
      expect(overlays(map(hidden)).open).toBeNull();
      expect(overlays(map(false)).open).toBeNull();
    }
  });
});
