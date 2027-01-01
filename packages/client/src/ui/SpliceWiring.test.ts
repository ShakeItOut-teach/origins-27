import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AS_OFFERED } from "../game/centrosomeView";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { refocus } from "../game/refocus";
import type * as Refocus from "../game/refocus";
import { splicer, ordered, transform } from "../game/splice.fixture";
import { LAST_SPLICE_KEY } from "../game/spliceMemory";
import { ArmyPicker } from "./ArmyPicker";
import { forgetHooks, playEffects, propsOf, renderHeld, walk } from "./heldHooks.fixture";
import { heldLegend } from "./legend.fixture";
import { LotQueue } from "./LotQueue";
import { SplicePanel } from "./SplicePanel";
import { SpliceList, SpliceQueue } from "./SpliceQueue";
import { SpliceRefusal } from "./SpliceRefusal";
import { SpliceStage } from "./SpliceStage";
import { SpliceTray } from "./SpliceTray";

vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  ...(await import("./heldHooks.fixture")).heldHooks,
}));
vi.mock("../game/refocus", async (original) => ({
  ...(await original<typeof Refocus>()),
  refocus: vi.fn(),
}));

const nothing = (): undefined => undefined;

function memory(kept?: string) {
  const items = new Map(kept === undefined ? [] : [[LAST_SPLICE_KEY, JSON.stringify(kept)]]);
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

function screen(opened: PlayerState, legend = heldLegend(false)) {
  const sent: Order[] = [];
  const field = { focus: vi.fn(), select: vi.fn() };
  const onOrder = (order: Order): undefined => void sent.push(order);
  const render = (state: PlayerState = opened) => {
    const props = {
      ...{ state, legend, onOrder, notes: null, children: null, lang: "fr" as const },
      ...{ onResearch: nothing, onOpen: nothing, onGo: nothing },
    };
    renderHeld(SplicePanel, props);
    const tree = renderHeld(SplicePanel, props);
    const [tray, queue, picker] = [
      propsOf(tree, SpliceTray),
      propsOf(tree, SpliceQueue),
      propsOf(tree, ArmyPicker),
    ];
    if (tray === null) throw new Error("page vide");
    tray.fieldRef.current = field as unknown as HTMLInputElement;
    playEffects();
    const shows = (type: unknown): boolean => walk(tree).some((node) => node.type === type);
    return { tray, queue, picker, shows, tree };
  };
  return { sent, field, render };
}

const shelf = memory();
beforeEach(() => {
  forgetHooks();
  shelf.items.clear();
  countGesturesOn(shelf);
  vi.mocked(refocus).mockClear();
  vi.stubGlobal("document", { activeElement: null });
  vi.stubGlobal("window", { localStorage: memory() });
});
afterEach(() => {
  countGesturesOn(null);
  vi.unstubAllGlobals();
});

const locked = ordered(splicer({ hunter: 4 }), [transform("hunter", "toxic", 4)]);
const drawn = (tray: Parameters<typeof SpliceTray>[0]) => {
  const { state, lang, queueSeen, onQueue, onOpen, onGo } = tray;
  return SpliceRefusal({
    ...{ state, lang, queueSeen, onQueue, onOpen, onGo, id: "pourquoi" },
    ...{ kind: "locked", cost: { sugar: 0, bricks: 0, proteins: 0 } },
  });
};

describe("la file du Spliceosome", () => {
  it("la file vidée se referme", () => {
    const { render } = screen(locked);
    render().queue?.onOpen(true);
    expect(render().shows(SpliceList)).toBe(true);
    const empty = splicer({ hunter: 4 });
    expect(render(empty).shows(SpliceList)).toBe(false);
    expect(render(locked).shows(SpliceStage)).toBe(true);
    expect(render(locked).queue?.open).toBe(false);
  });

  it("Voir la file la déplie", () => {
    const { render } = screen(locked);
    render().tray.onQueue();
    expect(render().shows(SpliceList)).toBe(true);
    expect(render().queue?.open).toBe(true);
  });

  it("Voir la file ouvre la liste, lui donne le focus, puis disparaît", () => {
    const { render } = screen(locked);
    const link = (): boolean =>
      renderToStaticMarkup(drawn(render().tray)).includes("splice-way-locked");
    expect(link()).toBe(true);
    render().tray.onQueue();
    expect(refocus).toHaveBeenCalledExactlyOnceWith("#births-list");
    const list = createElement(SpliceList, { state: locked, lang: "fr" });
    expect(renderToStaticMarkup(list)).toMatch(/<ol[^>]*id="births-list"[^>]*tabindex="-1"/i);
    expect(link()).toBe(false);
    expect(renderToStaticMarkup(drawn(render().tray))).toContain("Toutes se transforment déjà");
  });

  it("l'aide ouverte cache la file : le lien reste, et la referme", () => {
    const toggle = vi.fn();
    const { render } = screen(locked, heldLegend(true, toggle));
    render().tray.onQueue();
    expect(toggle).toHaveBeenCalledOnce();
    expect(render().tray.queueSeen).toBe(false);
  });
});

describe("le nombre et la troupe choisis", () => {
  it("le nombre proposé change : le champ reste sélectionné", () => {
    const { field, render } = screen(splicer({ hunter: 4 }));
    render();
    vi.stubGlobal("document", { activeElement: field });
    render(splicer({ hunter: 7 }));
    expect(field.select).toHaveBeenCalledOnce();
    render(splicer({ hunter: 7 })).tray.onAsked({ count: 3, by: "typed" });
    for (const hunter of [7, 9]) render(splicer({ hunter }));
    expect(field.select).toHaveBeenCalledOnce();
  });

  it("une transformation lancée est retenue, et choisie à la prochaine ouverture", () => {
    const device = memory();
    vi.stubGlobal("window", { localStorage: device });
    const both = splicer({ hunter: 4, armored: 3 });
    const { sent, render } = screen(both);
    render().picker?.onPick("armored");
    render().tray.onLaunch(AS_OFFERED);
    expect(sent).toMatchObject([{ type: "transformTroop", troop: "armored" }]);
    expect(device.items.get(LAST_SPLICE_KEY)).toBe('"armored"');
    forgetHooks();
    expect(screen(both).render().tray.splice.troop).toBe("armored");
  });

  it("Spliceosome : glisser le nombre ne redessine ni les choix ni la file (F-16)", () => {
    const { render } = screen(ordered(splicer(), [transform("hunter", "toxic", 5)]));
    const still = () => {
      const { tree } = render();
      return [ArmyPicker, SpliceQueue].map((type) =>
        walk(tree).find((node) => (node.type as unknown) === type),
      );
    };
    const before = still();
    render().tray.onAsked({ count: 12, by: "slid" });
    expect(render().tray.asked.count).toBe(12);
    for (const [index, node] of still().entries()) {
      expect(node).toBeDefined();
      expect(node).toBe(before[index]);
    }
  });
});

describe("les gestes du Spliceosome sont comptés (C-17)", () => {
  it("déplier la file des transformations est compté, par sa ligne comme par « Voir la file » ; la replier non (C-17)", () => {
    const { render } = screen(locked);
    render().tray.onQueue();
    expect(pendingGestures(shelf)).toEqual({ splicesOpen: 1 });
    render().tray.onQueue();
    expect(pendingGestures(shelf)).toEqual({ splicesOpen: 1 });
    const line = (open: boolean) =>
      propsOf(
        SpliceQueue({ state: locked, lang: "fr", open, onOpen: nothing, onOrder: nothing }),
        LotQueue,
      );
    line(true)?.onOpen(false);
    expect(pendingGestures(shelf)).toEqual({ splicesOpen: 1 });
    line(false)?.onOpen(true);
    expect(pendingGestures(shelf)).toEqual({ splicesOpen: 2 });
  });

  it("choisir une cellule fille et allumer « Lvl max » sont comptés ; l'éteindre non", () => {
    const { render } = screen(splicer({ hunter: 4, armored: 3 }));
    render().picker?.onPick("armored");
    expect(pendingGestures(shelf)).toEqual({ spliceTroop: 1 });
    render().tray.onTop(true);
    render().tray.onTop(false);
    expect(pendingGestures(shelf)).toEqual({ spliceTroop: 1, spliceTopOn: 1 });
  });
});

describe("chaque refus mène quelque part", () => {
  it("chaque chemin d'un refus mène au bon endroit", () => {
    const [onQueue, onOpen, onGo] = [vi.fn(), vi.fn(), vi.fn()];
    const touch = (kind: "away" | "none" | "locked" | "both"): void => {
      const refusal = SpliceRefusal({
        ...{ state: locked, lang: "fr", id: "pourquoi", queueSeen: false, kind },
        ...{ onQueue, onOpen, onGo, cost: { sugar: 0, bricks: 0, proteins: 0 } },
      });
      const way = walk(refusal)
        .map((node) => node.props as { "data-testid"?: string; onClick?: () => void })
        .find((props) => props["data-testid"] === `splice-way-${kind}`);
      if (way?.onClick === undefined) throw new Error(`aucun chemin : ${kind}`);
      way.onClick();
    };
    touch("away");
    expect(onGo).toHaveBeenCalledExactlyOnceWith({ tab: "map", rubric: "chart" });
    touch("both");
    expect(onGo).toHaveBeenCalledTimes(2);
    touch("none");
    expect(onOpen).toHaveBeenCalledExactlyOnceWith("nursery");
    touch("locked");
    expect(onQueue).toHaveBeenCalledOnce();
  });
});
