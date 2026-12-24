import type { MouseEvent } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { state } from "../ui/mapView.fixture";
import { noteGesture } from "./gestures";
import { oceanBeings } from "./mapBeings";
import { SHOW_ALL } from "./mapFilter";
import { oceanTouch } from "./oceanTouch";
import type { WorldCameraControl } from "./useWorldCamera";
import { SPAN } from "./worldView";

vi.mock("./gestures", () => ({ noteGesture: vi.fn() }));

class FakeElement {
  constructor(private readonly center: { readonly x: number; readonly y: number }) {}
  closest(): this {
    return this;
  }
  querySelector(): null {
    return null;
  }
  getBoundingClientRect(): object {
    return { left: this.center.x - 26, top: this.center.y - 26, width: 52, height: 52 };
  }
}

const CELL = 20;
const FRAME = { width: 400, height: 500 };
const settled = { x: 0, y: 0, span: 25 };
const view = {
  settled,
  cellUnder: (x: number, y: number) => ({ x: x / CELL, y: y / CELL }),
} as unknown as WorldCameraControl;
const [being] = oceanBeings(state, { prey: true, world: true, predators: true }, SHOW_ALL);
if (being === undefined) throw new Error("océan vide");
const dot = { ...being, id: "o:dot", x: 2, y: 0 };
const onTarget = vi.fn();
const onPick = vi.fn();
const stopPropagation = vi.fn();

const touch = (moving = false) =>
  oceanTouch(view, FRAME, { beings: [dot], dots: [dot], moving, onTarget, onPick });

const at = (x: number, y: number, more: object = {}): MouseEvent =>
  ({
    clientX: x,
    clientY: y,
    detail: 1,
    target: new FakeElement({ x: 24, y: 0 }),
    stopPropagation,
    ...more,
  }) as unknown as MouseEvent;

beforeEach(() => {
  vi.stubGlobal("Element", FakeElement);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("le doigt sur la carte", () => {
  it("le doigt sur un point posé sur un anneau ouvre le point", () => {
    touch().dot(at(40, 0));
    expect(onTarget).toHaveBeenCalledExactlyOnceWith("o:dot");
    expect(stopPropagation).toHaveBeenCalledOnce();
  });

  it("au centre d'un anneau, c'est l'anneau qui s'ouvre, même avec un point tout près", () => {
    touch().dot(at(31, 0));
    touch().dot(at(40, 14));
    touch().dot(at(40, 0, { detail: 0 }));
    expect(onTarget).not.toHaveBeenCalled();
    expect(stopPropagation).not.toHaveBeenCalled();
  });

  it("un point au centre de l'anneau s'ouvre au centre, et l'anneau autour", () => {
    for (const drift of [0, 0.1, -0.1]) {
      const centered = { ...dot, x: (24 + drift) / CELL };
      const onRing = oceanTouch(view, FRAME, {
        beings: [centered],
        dots: [centered],
        moving: false,
        onTarget,
        onPick,
      });
      for (const [x, y] of [
        [24, 0],
        [18, 0],
        [30, 0],
        [24, 9],
      ] as const) {
        onRing.dot(at(x, y));
        expect(onTarget).toHaveBeenCalledExactlyOnceWith("o:dot");
        expect(stopPropagation).toHaveBeenCalledOnce();
        vi.clearAllMocks();
      }
      onRing.dot(at(39, 0));
      onRing.dot(at(24, 15));
      expect(onTarget).not.toHaveBeenCalled();
      expect(stopPropagation).not.toHaveBeenCalled();
    }
  });

  it("l'eau ouvre le point le plus proche, ou choisit la case en déménagement", () => {
    touch(true).water(at(50, 0));
    expect(onTarget).toHaveBeenCalledExactlyOnceWith("o:dot");
    touch(true).water(at(200, 100));
    expect(onPick).toHaveBeenLastCalledWith({ x: 10, y: 5 });
    touch(true).water(at(0, 0, { detail: 0 }));
    expect(onPick).toHaveBeenLastCalledWith({ x: 0, y: 0 });
    expect(noteGesture).toHaveBeenCalledTimes(2);
    touch(false).water(at(200, 100));
    expect(onPick).toHaveBeenCalledTimes(2);
  });

  it("de loin, l'eau n'ouvre rien", () => {
    const far = { ...view, settled: { ...settled, span: SPAN.max } };
    oceanTouch(far, FRAME, { beings: [dot], dots: [], moving: true, onTarget, onPick }).water(
      at(40, 0),
    );
    expect(onTarget).not.toHaveBeenCalled();
    expect(onPick).not.toHaveBeenCalled();
  });
});
