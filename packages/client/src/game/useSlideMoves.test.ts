import { createPlayer } from "@o27/core";
import type * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "./liveHooks.fixture";
import { HOLD_MS } from "./pressHold";
import type { Layout } from "./slidePlace";
import type { PointerFacts } from "./useSlideDrag";
import { useSlideMoves } from "./useSlideMoves";
import type { SlideMoves } from "./useSlideMoves";
import { useSlidePlaces } from "./useSlidePlaces";
import type { SlidePlaces } from "./useSlidePlaces";

const noted = vi.hoisted((): string[] => []);
const focused = vi.hoisted((): unknown[] => []);

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});
vi.mock("./gestures", () => ({ noteGesture: (id: string) => noted.push(id) }));
vi.mock("./refocus", () => ({ refocus: (target: unknown) => focused.push(target) }));

const NOW = Date.UTC(2026, 11, 24, 9, 0);
const state = { ...createPlayer(3, NOW - 86_400_000, NOW), tier: 9 };
const UNIT = 50;
const SLOTS = [{ id: "cilia" }, { id: "wall" }, { id: "vacuole" }] as const;

const pointer = (x: number, y: number): PointerFacts => ({
  button: 0,
  pointerId: 1,
  clientX: x,
  clientY: y,
  currentTarget: { setPointerCapture: () => undefined },
});

function board(first: Layout = {}) {
  let layout = first;
  let changes = 0;
  let moves: SlideMoves | null = null;
  let places: SlidePlaces | null = null;
  const Probe = (props: { readonly layout: Layout; readonly movable: boolean }): null => {
    places = useSlidePlaces(state, SLOTS, props.layout);
    moves = useSlideMoves(places, props.movable, {
      layout: props.layout,
      change: (next) => {
        layout = next;
        changes += 1;
      },
      lift: () => undefined,
    });
    return null;
  };
  const mounted = mountLive(Probe, { layout, movable: true });
  const now = (): SlideMoves => {
    mounted.set({ layout, movable: true });
    if (moves === null) throw new Error("pas rendu");
    return moves;
  };
  const at = (id: "cilia" | "wall" | "vacuole") => {
    now();
    if (places === null) throw new Error("pas rendu");
    return places.pointOf(id);
  };
  const lift = (id: "cilia" | "wall"): void => {
    now().bind(id).onPointerDown(pointer(100, 100));
    vi.advanceTimersByTime(HOLD_MS);
  };
  const drag = (id: "cilia" | "wall", to: { x: number; y: number }): void => {
    const from = at(id);
    lift(id);
    const end = pointer(100 + (to.x - from.x) * UNIT, 100 + (to.y - from.y) * UNIT);
    now().bind(id).onPointerMove(end);
    now().bind(id).onPointerUp(end);
  };
  const hold = (id: "cilia" | "wall"): void => {
    lift(id);
    now().bind(id).onPointerUp(pointer(100, 100));
  };
  return { now, at, lift, drag, hold, saved: () => layout, changes: () => changes };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", globalThis);
});

afterEach(() => {
  noted.length = 0;
  focused.length = 0;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("poser un organite n'importe où sur la plaque (ADR 0182)", () => {
  it("lâché dans l'eau libre, il reste là où est le doigt ; le geste est compté une fois", () => {
    const { drag, at, saved, now } = board();
    drag("cilia", { x: 1.37, y: 5.12 });
    expect(at("cilia").x).toBeCloseTo(1.37, 2);
    expect(at("cilia").y).toBeCloseTo(5.12, 2);
    expect(Object.keys(saved()).at(-1)).toBe("cilia");
    expect(noted).toEqual(["slideLift", "slideMove"]);
    expect(now().settled).toMatchObject({ id: "cilia" });
  });

  it("lâché sur la cellule, sur un voisin ou dehors : au plus près, le voisin ne bouge pas", () => {
    const { drag, at } = board();
    const wall = at("wall");
    drag("cilia", { x: 3.1, y: 3 });
    expect(Math.hypot(at("cilia").x - 3, at("cilia").y - 3)).toBeGreaterThan(1.4);
    drag("cilia", { x: wall.x - 0.1, y: wall.y + 0.2 });
    expect(at("wall")).toEqual(wall);
    expect(Math.hypot(at("cilia").x - wall.x, at("cilia").y - wall.y)).toBeCloseTo(1, 1);
    drag("cilia", { x: -3, y: 9 });
    expect(at("cilia")).toEqual({ x: 0.5, y: 5.5 });
  });

  it("pendant le glisser, l'arrivée se connaît, et c'est bien là qu'il se pose", () => {
    const { lift, now, at } = board();
    const from = at("cilia");
    lift("cilia");
    expect(now().aim).toBeNull();
    const over = pointer(100 + (3.4 - from.x) * UNIT, 100 + (3.2 - from.y) * UNIT);
    now().bind("cilia").onPointerMove(over);
    const { aim } = now();
    now().bind("cilia").onPointerUp(over);
    expect(aim).not.toBeNull();
    expect(at("cilia").x).toBeCloseTo(aim?.x ?? -1, 2);
    expect(at("cilia").y).toBeCloseTo(aim?.y ?? -1, 2);
  });

  it("lâché sur place, il reste pris ; un toucher sur la plaque l'y pose, compté des deux façons", () => {
    const { hold, now, at } = board();
    hold("cilia");
    expect(now().holding?.id).toBe("cilia");
    expect(noted).toEqual(["slideLift"]);
    now().touch(0.5 / 6, 5.5 / 6);
    expect(now().holding).toBeNull();
    expect(at("cilia")).toEqual({ x: 0.5, y: 5.5 });
    expect(noted).toEqual(["slideLift", "slideTap", "slideMove"]);
    expect(focused).toEqual(['[data-testid="slot-cilia"]']);
  });

  it("touché lui-même, il est reposé sans bouger ni compter", () => {
    const { hold, now, at, changes } = board();
    const from = at("cilia");
    hold("cilia");
    now().touch((from.x + 0.3) / 6, from.y / 6);
    expect(now().holding).toBeNull();
    expect(changes()).toBe(0);
    expect(noted).toEqual(["slideLift"]);
  });

  it("aux flèches : un petit pas dans le vrai sens, une suite de pas comptée une fois", () => {
    const { now, at } = board();
    const from = at("cilia");
    now().press("cilia", "ArrowDown");
    now().press("cilia", "ArrowRight");
    expect(at("cilia").x).toBeCloseTo(from.x + 0.25, 2);
    expect(noted).toEqual(["slideMove"]);
    now().rest();
    now().press("cilia", "ArrowLeft");
    expect(noted).toEqual(["slideMove", "slideMove"]);
    now().press("cilia", "ArrowLeft");
    expect(at("cilia").x).toBeCloseTo(from.x, 2);
    expect(noted).toHaveLength(2);
  });

  it("pris au doigt par un lecteur d'écran : un pas par bouton, il reste pris", () => {
    const { hold, now, at } = board();
    const from = at("wall");
    hold("wall");
    now().nudge("ArrowDown");
    now().nudge("ArrowDown");
    expect(at("wall").y).toBeCloseTo(from.y + 0.5, 2);
    expect(now().holding?.id).toBe("wall");
    expect(noted).toEqual(["slideLift", "slideMove", "slideTap"]);
  });

  it("un geste repris par le navigateur : pris, pas déplacé, et compté comme coupé", () => {
    const { lift, now, changes } = board();
    lift("cilia");
    now().bind("cilia").onPointerMove(pointer(300, 300));
    now().bind("cilia").onPointerCancel();
    expect(now().holding?.id).toBe("cilia");
    expect(changes()).toBe(0);
    expect(noted).toEqual(["slideLift", "slideCut"]);
  });
});
