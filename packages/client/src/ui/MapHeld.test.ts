import { oceanRivals, withCrowd } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type * as React from "react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AUTO_HARVEST_UNDERSTOOD_KEY } from "../game/autoHarvestNotice";
import { humanCard } from "../game/human.fixture";
import { rivalAtCell } from "../game/mapBeings";
import { requestMapCenter, requestMapFocus } from "../game/mapFocus";
import type * as UseFrame from "../game/useFrame";
import { AutoHarvestNotice } from "./AutoHarvestNotice";
import { AutoHarvestWindow } from "./AutoHarvestWindow";
import { CutSheets } from "./CutSheets";
import type { CutOpen } from "./CutSheets";
import { CutTable } from "./CutTable";
import { DropView } from "./DropView";
import { forgetHooks, playEffects, propsOf, renderHeld } from "./heldHooks.fixture";
import { MapTools } from "./MapTools";
import { MapOverlays, MapView } from "./MapView";
import { FRAME, mapProps, stubShelf } from "./mapView.fixture";
import { OceanView } from "./OceanView";

vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  ...(await import("./heldHooks.fixture")).heldHooks,
}));

vi.mock("../game/useFrame", async (original) => ({
  ...(await original<typeof UseFrame>()),
  useFrame: () => FRAME,
}));

const map = (hidden: boolean, more: Partial<ComponentProps<typeof MapView>> = {}): unknown =>
  renderHeld(MapView.type, { ...mapProps(true, hidden), ...more });

function found<P>(tree: unknown, component: (props: P) => unknown): P {
  const props = propsOf(tree, component);
  if (props === null) throw new Error("absent de la carte");
  return props;
}

let shelf = new Map<string, string>();

beforeEach(() => {
  forgetHooks();
  shelf = stubShelf();
  vi.stubGlobal("requestAnimationFrame", () => 0);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const CALM = { preventScroll: true };

function keyboard() {
  const focused: unknown[] = [];
  const next: (() => void)[] = [];
  const modal = { open: false };
  class Button {
    constructor(readonly name: string) {}
    focus(options?: FocusOptions): void {
      focused.push([this.name, options]);
    }
  }
  const seen: Readonly<Record<string, (tree: unknown) => boolean>> = {
    "cut-table-back": (tree) => propsOf(tree, CutTable) !== null,
    "cut-legend-open": (tree) => propsOf(tree, MapTools) !== null,
  };
  vi.stubGlobal("HTMLElement", Button);
  vi.stubGlobal("requestAnimationFrame", (run: () => void) => next.push(run));
  vi.stubGlobal("document", {
    querySelectorAll: () => (modal.open ? [{ contains: () => false }] : []),
    querySelector: (selector: string) => {
      const name = /^\[data-testid="(.+)"\]$/.exec(selector)?.[1] ?? "";
      return seen[name]?.(map(false)) === true ? new Button(name) : null;
    },
  });
  const frame = (): void => {
    for (const run of next.splice(0)) run();
  };
  return { focused, modal, frame };
}

describe("une case demandée depuis un rapport ou la fiche d'un joueur (ADR 0193)", () => {
  const { state } = mapProps(true);
  const [near] = oceanRivals(state);
  if (near === undefined) throw new Error("aucun rival sur la carte");
  const { x, y, zone } = near;

  it("deux cellules sur la même case : la carte ouvre celle du joueur demandé", () => {
    const met = withCrowd(state, { cards: [{ ...humanCard(300), x, y, zone }] });
    expect(near.id).not.toBe("o:300");
    expect(rivalAtCell(met, near)?.id).toBe(near.id);
    const opened = (id?: string): CutOpen | null => {
      forgetHooks();
      map(false, { state: met });
      playEffects();
      requestMapFocus({ x, y }, id);
      return found(map(false, { state: met }), MapOverlays).open;
    };
    expect(opened("o:300")).toEqual({ type: "target", id: "o:300" });
    expect(opened()).toEqual({ type: "target", id: near.id });
    expect(opened("o:509")).toBeNull();
    expect(found(map(false, { state: met }), OceanView).mark).toEqual({ x, y });
  });

  it("une case demandée donne le focus à la carte, au clavier (F-11, F-12)", () => {
    const { focused, modal, frame } = keyboard();
    map(false);
    playEffects();
    requestMapCenter({ x, y });
    frame();
    expect(focused).toEqual([]);
    requestMapFocus({ x: 60, y: -90 });
    frame();
    expect(focused).toEqual([["cut-legend-open", CALM]]);
    requestMapFocus({ x, y });
    modal.open = true;
    frame();
    expect(focused).toHaveLength(1);
    modal.open = false;
    frame();
    expect(focused).toEqual([
      ["cut-legend-open", CALM],
      ["cut-legend-open", CALM],
    ]);
  });
});

describe("une seule vue à la fois", () => {
  it("avant l'océan, la goutte ; l'océan ouvert, l'océan seul", () => {
    expect(propsOf(map(false, { showWorld: false }), DropView)).not.toBeNull();
    expect(propsOf(map(false, { showWorld: false }), OceanView)).toBeNull();
    expect(propsOf(map(false), OceanView)).not.toBeNull();
    expect(propsOf(map(false), DropView)).toBeNull();
  });

  it("la goutte reste derrière l'annonce de l'océan ; ensuite, elle ne revient plus", () => {
    stubShelf(false);
    expect(propsOf(map(false), DropView)).not.toBeNull();
    forgetHooks();
    stubShelf(true);
    expect(propsOf(map(false), DropView)).toBeNull();
    forgetHooks();
    vi.stubGlobal("window", { localStorage: { getItem: () => null, setItem: () => undefined } });
    expect(propsOf(map(false), OceanView)).not.toBeNull();
  });

  it("tant qu'un ordre attend sa réponse, la carte ne retient pas la zone prévue", () => {
    const kept = stubShelf(true);
    const [before] = kept.values();
    const risen = { ...mapProps(true).state, zone: 1 };
    map(false, { state: risen, isSettled: false });
    playEffects();
    expect([...kept.values()]).toEqual([before]);
    map(false, { state: risen });
    playEffects();
    expect(found(map(false, { state: risen }), MapOverlays).thread.moment).toEqual({
      type: "ascent",
      from: 0,
      to: 1,
    });
  });

  it("toucher sa cellule dans l'océan mène à la cellule", () => {
    const onHome = vi.fn();
    found(map(false, { onHome }), OceanView).onHome();
    expect(onHome).toHaveBeenCalledOnce();
  });

  it("« ma cellule » ramène à la vue de départ, d'où que l'on soit", () => {
    found(map(false), MapTools).onYou();
    expect(found(map(false), OceanView).aim).toEqual({ spot: null, close: true });
  });

  it("le tableau s'ouvre par son bouton, et rend la vue d'où l'on vient", () => {
    found(map(false), MapTools).onTable();
    expect(propsOf(map(false), OceanView)).toBeNull();
    found(map(false), CutTable).onBack();
    expect(propsOf(map(false), OceanView)).not.toBeNull();
  });

  it("du tableau à la carte et retour, au clavier (F-11)", () => {
    const { focused, frame } = keyboard();
    found(map(false), MapTools).onTable();
    frame();
    found(map(false), CutTable).onBack();
    frame();
    expect(focused).toEqual([
      ["cut-table-back", CALM],
      ["cut-legend-open", CALM],
    ]);
  });

  it("cachée, elle ne calcule plus un tableau que personne ne voit (F-16)", () => {
    found(map(false), MapTools).onTable();
    expect(propsOf(map(true), CutTable)).toBeNull();
  });

  it("la fiche « Changer de zone », et elle seule, dit à la carte de garder la cellule en vue", () => {
    const isTold = (open: CutOpen | null): boolean => {
      found(map(false), MapOverlays).onOpen(open);
      return found(map(false), OceanView).isZoneOpen;
    };
    expect(isTold({ type: "rise" })).toBe(true);
    expect(isTold({ type: "cell", cell: { x: 3, y: 4 } })).toBe(false);
    expect(isTold(null)).toBe(false);
  });

  it("« Aller à » marque la case et y mène", () => {
    found(map(false), MapTools).onGoTo({ x: 60, y: -90 });
    const ocean = found(map(false), OceanView);
    expect(ocean.mark).toEqual({ x: 60, y: -90 });
    expect(ocean.aim?.spot).toEqual({ x: 60, y: -90 });
  });
});

describe("la case du joueur change", () => {
  const away = (state: PlayerState): PlayerState => ({ ...state, place: { x: 40, y: -60 } });
  it("la case du joueur change : la carte revient à la vue de départ", () => {
    const ocean = (more: Partial<ComponentProps<typeof MapView>> = {}) =>
      found(map(false, more), OceanView);
    const { kept } = ocean();
    playEffects();
    expect(ocean().aim).toBeNull();
    (kept as { current: unknown }).current = { x: 1, y: 2, span: 14 };
    const moved = { state: away(mapProps(true).state) };
    ocean(moved);
    playEffects();
    expect(ocean(moved).aim).toEqual({ spot: null, close: true });
    expect(kept.current).toBeNull();
  });

  it("une case demandée au même moment par un rapport reste prioritaire", () => {
    map(false);
    playEffects();
    const moved = { state: away(mapProps(true).state) };
    map(true);
    playEffects();
    requestMapFocus({ x: 60, y: -90 });
    map(false, moved);
    playEffects();
    expect(found(map(false, moved), OceanView).aim?.spot).toEqual({ x: 60, y: -90 });
  });
});

describe("ce que la carte a ouvert, quand elle se cache (G-18)", () => {
  it("la Vacuole ouverte depuis une fiche ferme cette fiche : elle ne revient pas seule", () => {
    const sheets: CutOpen[] = [{ type: "rise" }, { type: "cell", cell: { x: 3, y: 4 } }];
    for (const sheet of sheets) {
      let hidden = false;
      const onOpenStore = (): void => {
        hidden = true;
      };
      found(map(hidden), MapOverlays).onOpen(sheet);
      const shown = found(map(hidden, { onOpenStore }), MapOverlays);
      propsOf(MapOverlays(shown), CutSheets)?.onOpenStore();
      expect(shown.open).toBe(sheet);
      expect(found(map(hidden), MapOverlays).open).toBeNull();
      expect(found(map(false), MapOverlays).open).toBeNull();
    }
  });
});

describe("la fenêtre de la récolte automatique sur la carte", () => {
  it("elle s'ouvre à côté de la carte, pas dans un outil", () => {
    const beside = (): unknown => MapOverlays(found(map(false), MapOverlays));
    expect(propsOf(beside(), AutoHarvestWindow)).toBeNull();
    found(map(false), MapTools).onAutoNotice();
    expect(propsOf(map(false), AutoHarvestWindow)).toBeNull();
    found(beside(), AutoHarvestWindow).onClose();
    expect(propsOf(beside(), AutoHarvestWindow)).toBeNull();
  });

  it("la fermer retient J'ai compris", () => {
    const onClose = vi.fn();
    const notice = (): ComponentProps<typeof AutoHarvestNotice> =>
      found(renderHeld(AutoHarvestWindow, { lang: "fr", onClose }), AutoHarvestNotice);
    notice().onClose();
    expect(shelf.has(AUTO_HARVEST_UNDERSTOOD_KEY)).toBe(false);
    notice().onUnderstood(true);
    notice().onClose();
    expect(shelf.get(AUTO_HARVEST_UNDERSTOOD_KEY)).toBe("1");
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
