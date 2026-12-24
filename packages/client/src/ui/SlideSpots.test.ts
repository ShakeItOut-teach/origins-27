import { createPlayer } from "@o27/core";
import { createElement } from "react";
import type * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { ringSlots } from "../game/cellSlots";
import { SPOTS, placeOn, settleLayout } from "../game/slideLayout";
import type { Movable } from "../game/slideLayout";
import { SLIDE_LOOK_DEFAULT } from "../game/slideLook";
import type { SlideLook } from "../game/slideLook";
import type { PointerFacts } from "../game/useSlideDrag";
import { forgetHooks, propsOf, renderHeld, walk } from "./heldHooks.fixture";
import { Slide } from "./Slide";
import { SlideLayer } from "./SlideParts";
import { SlideSpots } from "./SlideSpots";

vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  ...(await import("./heldHooks.fixture")).heldHooks,
}));

const { readFileSync } = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const css = readFileSync(new URL("./SlideLayer.css", import.meta.url), "utf8");
const rule = (selector: string): string => css.split(`\n${selector} {`)[1]?.split("}")[0] ?? "";

const NOW = Date.UTC(2026, 11, 24, 9, 0);
const state = { ...createPlayer(3, NOW - 86_400_000, NOW), tier: 9 };
const ids = ringSlots(state).map((slot) => slot.id);
const layout = settleLayout(ids, {});
const noop = (): void => undefined;

const spots = (onMove: (id: Movable, spot: number) => void, release: () => void) =>
  createElement(SlideSpots, {
    lang: "fr",
    holding: { id: "cilia", swallow: () => false, release },
    ids,
    layout,
    onMove,
  });

function shelf() {
  const kept = new Map<string, string>();
  return {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  };
}

afterEach(() => {
  forgetHooks();
  countGesturesOn(null);
  vi.unstubAllGlobals();
});

describe("les cases d'un organite pris (ADR 0178)", () => {
  it("chaque case du tour sauf la sienne : libre, elle se montre ; prise, elle dit l'échange", () => {
    const html = renderToStaticMarkup(spots(noop, noop));
    const buttons = html.match(/<button[^>]*>/g) ?? [];
    expect(buttons).toHaveLength(SPOTS.length - 1);
    expect(buttons.filter((one) => one.includes("is-free"))).toHaveLength(
      SPOTS.length - ids.length,
    );
    const vacuole = String(layout.vacuole + 1);
    expect(html).toContain(`aria-label="Échanger avec Vacuole, case ${vacuole}"`);
    const free = SPOTS.findIndex((_, spot) => !Object.values(layout).includes(spot));
    expect(html).toContain(`aria-label="Poser ici, case ${String(free + 1)}"`);
    expect(html).not.toContain(`data-testid="slide-spot-${String(layout.cilia + 1)}"`);
  });

  it("une case touchée le pose, le lâche, et se compte", () => {
    vi.stubGlobal("requestAnimationFrame", noop);
    const storage = shelf();
    countGesturesOn(storage);
    const moved: [Movable, number][] = [];
    let released = 0;
    const element = spots(
      (id, spot) => moved.push([id, spot]),
      () => (released += 1),
    );
    const taken = walk(renderHeld(SlideSpots, element.props)).find(
      (node) =>
        (node.props as { "data-testid"?: string })["data-testid"] ===
        `slide-spot-${String(layout.vacuole + 1)}`,
    );
    (taken?.props as { onClick: () => void }).onClick();
    expect(moved).toEqual([["cilia", layout.vacuole]]);
    expect(released).toBe(1);
    expect(pendingGestures(storage)).toEqual({ slideTap: 1 });
    expect(placeOn(layout, "cilia", layout.vacuole).vacuole).toBe(layout.cilia);
  });
});

describe("la lame garde un organite que le navigateur a coupé (ADR 0178)", () => {
  const looks: SlideLook[] = [];
  const slide = (shown: boolean): unknown =>
    renderHeld(Slide, {
      state,
      lang: "fr",
      shown,
      onPick: noop,
      look: SLIDE_LOOK_DEFAULT,
      onLook: (next: SlideLook) => looks.push(next),
      panel: null,
      onPanel: noop,
      aimed: null,
      onLift: noop,
      tip: null,
      children: null,
    });
  const pointer: PointerFacts = {
    button: 0,
    pointerId: 1,
    clientX: 10,
    clientY: 10,
    currentTarget: { setPointerCapture: noop },
  };
  const holding = (shown: boolean) => propsOf(slide(shown), SlideLayer)?.holding ?? null;

  it("il reste pris, rien n'est gardé sur l'appareil, la coupure se compte ; un autre onglet le lâche", () => {
    vi.useFakeTimers();
    vi.stubGlobal("window", globalThis);
    const storage = shelf();
    countGesturesOn(storage);
    const hand = propsOf(slide(true), SlideLayer)?.bind("cilia");
    hand?.onPointerDown(pointer);
    vi.advanceTimersByTime(1000);
    hand?.onPointerCancel();
    vi.useRealTimers();
    expect(holding(true)?.id).toBe("cilia");
    expect(looks).toEqual([]);
    expect(pendingGestures(storage)).toEqual({ slideLift: 1, slideCut: 1 });
    holding(false);
    expect(holding(true)).toBeNull();
  });
});

describe("le navigateur ne reprend plus le doigt posé sur un organite (ADR 0178)", () => {
  it("un organite qui se déplace garde tous les gestes ; sa gravure ne reçoit pas le doigt", () => {
    expect(rule(".slide-organelle.is-movable")).toContain("touch-action: none;");
    expect(rule(".slide-disc")).toContain("pointer-events: none;");
  });

  it("une case se touche sur la hauteur ou la largeur d'un doigt", () => {
    expect(rule(".slide-spot::after")).toContain("height: max(100%, var(--touch));");
    expect(rule(".slide-spot.is-side::after")).toContain("width: max(100%, var(--touch));");
  });
});
