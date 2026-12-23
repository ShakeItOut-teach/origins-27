import type * as React from "react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AUTO_HARVEST_UNDERSTOOD_KEY } from "../game/autoHarvestNotice";
import { CUT_MEMORY_KEY } from "../game/cutMemory";
import { AutoHarvestNotice } from "./AutoHarvestNotice";
import { AutoHarvestWindow } from "./AutoHarvestWindow";
import { CutControls } from "./CutControls";
import { CutLame } from "./CutLame";
import { CutSheets } from "./CutSheets";
import type { CutOpen } from "./CutSheets";
import { CutTable } from "./CutTable";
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

const shelf = new Map<string, string>();

beforeEach(() => {
  forgetHooks();
  shelf.clear();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => shelf.get(key) ?? null,
      setItem: (key: string, value: string) => shelf.set(key, value),
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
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

describe("la fenêtre de la récolte automatique sur la carte", () => {
  it("la récolte automatique ouvre sa fenêtre à côté de la coupe", () => {
    const beside = (): unknown => CutOverlays(overlays(map(false)));
    expect(propsOf(beside(), AutoHarvestWindow)).toBeNull();
    propsOf(map(false), CutControls)?.onAutoNotice();
    expect(propsOf(map(false), AutoHarvestWindow)).toBeNull();
    const opened = propsOf(beside(), AutoHarvestWindow);
    expect(opened).not.toBeNull();
    opened?.onClose();
    expect(propsOf(beside(), AutoHarvestWindow)).toBeNull();
  });

  it("fermer la fenêtre de la récolte retient J'ai compris", () => {
    const onClose = vi.fn();
    const notice = (): ComponentProps<typeof AutoHarvestNotice> | null =>
      propsOf(renderHeld(AutoHarvestWindow, { lang: "fr", onClose }), AutoHarvestNotice);
    notice()?.onClose();
    expect(shelf.has(AUTO_HARVEST_UNDERSTOOD_KEY)).toBe(false);
    notice()?.onUnderstood(true);
    notice()?.onClose();
    expect(shelf.get(AUTO_HARVEST_UNDERSTOOD_KEY)).toBe("1");
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe("du tableau à la coupe, au clavier", () => {
  it("le bouton de la carte rend la coupe et pose le focus sur votre cellule (F-11)", () => {
    const focused: unknown[] = [];
    class Home {
      focus(options?: FocusOptions): void {
        focused.push(options);
      }
    }
    vi.stubGlobal("HTMLElement", Home);
    vi.stubGlobal("requestAnimationFrame", (run: () => void) => {
      run();
      return 0;
    });
    vi.stubGlobal("document", {
      querySelector: (selector: string) =>
        selector === '[data-testid="map-home"]' && propsOf(map(false), CutLame) !== null
          ? new Home()
          : null,
    });
    shelf.set(CUT_MEMORY_KEY, JSON.stringify({ view: "table" }));
    propsOf(map(false), CutTable)?.onCut();
    expect(focused).toEqual([{ preventScroll: true }]);
  });
});
