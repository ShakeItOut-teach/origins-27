import { DAY_MS, playerCell } from "@o27/core";
import type * as React from "react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SHOW_ALL } from "../game/mapFilter";
import { nearSpots } from "../game/nearSpots";
import type * as NearSpots from "../game/nearSpots";
import { nearGround } from "../game/nearGround";
import type * as NearGround from "../game/nearGround";
import { EMPTY_FRAME } from "../game/useFrame";
import type * as UseFrame from "../game/useFrame";
import { cellSize } from "../game/worldView";
import type { WorldCamera, WorldFrame } from "../game/worldView";
import { forgetHooks, playEffects, propsOf, renderHeld, walk } from "./heldHooks.fixture";
import { FRAME, state } from "./mapView.fixture";
import { DropView } from "./DropView";
import { OceanSpots } from "./OceanSpots";
import { OceanView } from "./OceanView";
import type { MapAim } from "./OceanView";

let frame: WorldFrame = EMPTY_FRAME;

vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  ...(await import("./heldHooks.fixture")).heldHooks,
}));

vi.mock("../game/useFrame", async (original) => ({
  ...(await original<typeof UseFrame>()),
  useFrame: () => frame,
}));

vi.mock("../game/nearGround", async (original) => {
  const real = await original<typeof NearGround>();
  return { ...real, nearGround: vi.fn(real.nearGround) };
});

vi.mock("../game/nearSpots", async (original) => {
  const real = await original<typeof NearSpots>();
  return { ...real, nearSpots: vi.fn(real.nearSpots) };
});

const noop = (): void => undefined;
const DROP = { prey: true, world: false, predators: false };
const SHOW = { prey: true, world: true, predators: true };
const kept: { current: WorldCamera | null } = { current: null };

const props = (aim: MapAim | null): ComponentProps<typeof OceanView> => ({
  state,
  lang: "fr",
  show: SHOW,
  filter: SHOW_ALL,
  trips: [],
  mark: null,
  aim,
  kept,
  moving: false,
  isZoneOpen: false,
  onOpen: noop,
  onPick: noop,
  tools: 2,
  dock: 3,
  hidden: false,
  onHome: noop,
});

function ocean(aim: MapAim | null): WorldCamera | null {
  const [, inner] = walk(renderHeld(OceanView, props(aim)));
  if (inner === undefined) return null;
  const measured = inner.type as (props: unknown) => unknown;
  return propsOf(measured(inner.props), OceanSpots)?.camera ?? null;
}

function camera(aim: MapAim | null): WorldCamera {
  for (let turn = 0; turn < 3; turn += 1) {
    ocean(aim);
    playEffects();
    vi.runAllTimers();
  }
  const seen = ocean(aim);
  if (seen === null) throw new Error("carte pas mesurée");
  return seen;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  vi.stubGlobal("requestAnimationFrame", () => 0);
  vi.stubGlobal("cancelAnimationFrame", noop);
  vi.mocked(nearGround).mockClear();
  vi.mocked(nearSpots).mockClear();
  frame = EMPTY_FRAME;
  kept.current = null;
});

afterEach(() => {
  forgetHooks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("la carte pas encore mesurée", () => {
  it("pas encore mesurée, la carte ne calcule rien", () => {
    expect(ocean(null)).toBeNull();
    expect(nearGround).not.toHaveBeenCalled();
    frame = FRAME;
    expect(ocean(null)).not.toBeNull();
    expect(nearGround).toHaveBeenCalled();
  });

  it("une case demandée avant la première mesure n'est pas écrasée par la vue de départ", () => {
    const spot = { x: 60, y: -90 };
    ocean({ spot, close: true });
    playEffects();
    frame = FRAME;
    expect(camera({ spot, close: true })).toMatchObject(spot);
  });

  it("et de même quand on revient du tableau, une ancienne vue gardée", () => {
    const spot = { x: 60, y: -90 };
    kept.current = { x: -20, y: 30, span: 40 };
    ocean({ spot, close: true });
    playEffects();
    frame = FRAME;
    expect(camera({ spot, close: true })).toMatchObject(spot);
  });
});

describe("la goutte", () => {
  const drop = (now: number): unknown =>
    renderHeld(DropView, {
      state: { ...state, now },
      lang: "fr",
      show: DROP,
      trips: [],
      tools: 1,
      dock: 1,
      hidden: false,
      onOpen: noop,
      onHome: noop,
    });

  it("la goutte pas encore mesurée ne place personne", () => {
    drop(state.now);
    expect(nearSpots).not.toHaveBeenCalled();
    frame = FRAME;
    drop(state.now);
    drop(state.now + 250);
    drop(state.now + DAY_MS / 24);
    expect(nearSpots).toHaveBeenCalledOnce();
  });
});

describe("la vue de départ", () => {
  it("la vue de départ suit le cadre tant qu'on n'a pas bougé", () => {
    frame = { width: 375, height: 446 };
    camera(null);
    frame = { width: 375, height: 510 };
    const now = camera(null);
    forgetHooks();
    kept.current = null;
    expect(now).toEqual(camera(null));
    const { x, y } = playerCell(state);
    const cell = cellSize(now, frame);
    expect(Math.abs(now.x - x) * cell).toBeLessThanOrEqual(73);
    expect(Math.abs(now.y - y) * cell).toBeLessThanOrEqual(73);
  });

  it("une vue qu'on a quittée reste où elle est, et se retrouve au retour du tableau", () => {
    frame = { width: 375, height: 446 };
    const spot = { x: 60, y: -90 };
    const there = camera({ spot, close: false });
    frame = { width: 375, height: 510 };
    expect(camera({ spot, close: false })).toEqual(there);
    expect(kept.current).toEqual(there);
  });
});
