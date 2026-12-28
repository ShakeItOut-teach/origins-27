import { oceanRadius } from "@o27/core";
import type * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearCamera, useCellClear } from "./cellClear";
import { mountLive } from "./liveHooks.fixture";
import type { Box } from "./mapBoxes";
import { HOME_PX } from "./mapLabels";
import { panCamera, project, zoomCamera } from "./worldView";
import type { WorldCamera, WorldFrame } from "./worldView";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

const PHONE = { width: 375, height: 509 };
const SMALL = { width: 320, height: 410 };
const CORNERS = { tools: 2, zoom: 2, dock: 3 };
const REACH = HOME_PX / 2;

const low = (frame: WorldFrame, top: number): Box => ({
  x: 0,
  y: top - frame.height / 2 + 400 / 2,
  width: frame.width,
  height: 400,
});

const at = (camera: WorldCamera, frame: WorldFrame, home: { x: number; y: number }) =>
  project(camera, frame, home);

describe("la cellule reste au-dessus de la fiche « Changer de zone » (ADR 0243, G-16)", () => {
  const start = { x: 0, y: 0, span: 15 };
  const home = { x: 0, y: 0 };

  it("cachée par la fiche, elle remonte entière dans la partie libre", () => {
    for (const [frame, top] of [
      [PHONE, 242],
      [SMALL, 130],
    ] as const) {
      const ground = { home, frame, corners: CORNERS };
      const next = clearCamera(start, ground, low(frame, top));
      if (next === null) throw new Error("la carte n'a pas bougé");
      const seen = at(next, frame, home);
      expect(seen.y - REACH).toBeGreaterThanOrEqual(0);
      expect(seen.y + REACH).toBeLessThanOrEqual(top);
      expect(next.span).toBe(start.span);
      expect(clearCamera(next, ground, low(frame, top))).toBeNull();
    }
  });

  it("déjà visible, rien ne bouge ; sous un bouton ou hors de l'écran, elle revient", () => {
    const ground = { home, frame: PHONE, corners: CORNERS };
    const sheet = low(PHONE, 350);
    const moved = (dx: number, dy: number): boolean =>
      clearCamera(panCamera(start, PHONE, dx, dy), ground, sheet) !== null;
    expect(moved(0, 0)).toBe(false);
    expect(moved(0, 63)).toBe(false);
    expect(moved(0, 65)).toBe(true);
    expect(moved(150, -200)).toBe(true);
    expect(moved(-300, 0)).toBe(true);
  });

  it("posée à droite, la fiche ne fait bouger que la cellule qu'elle cache", () => {
    const frame = { width: 1024, height: 708 };
    const sheet = { x: 362, y: 170, width: 300, height: 368 };
    const ground = { home, frame, corners: CORNERS };
    expect(clearCamera(start, ground, sheet)).toBeNull();
    const under = panCamera(start, frame, 300, 150);
    expect(clearCamera(under, ground, sheet)).not.toBeNull();
  });

  it("au bord du monde aussi, et le doigt repart de là sans saut", () => {
    const edge = oceanRadius() - 1;
    for (const far of [
      { x: 0, y: edge },
      { x: 0, y: -edge },
      { x: edge, y: 0 },
      { x: -edge, y: 0 },
    ]) {
      const ground = { home: far, frame: PHONE, corners: CORNERS };
      const next = clearCamera({ ...far, span: 15 }, ground, low(PHONE, 242));
      if (next === null) throw new Error("la carte n'a pas bougé");
      expect(at(next, PHONE, far).y + REACH).toBeLessThanOrEqual(242);
      const slid = panCamera(next, PHONE, -Math.sign(next.x), -Math.sign(next.y));
      expect(Math.hypot(slid.x - next.x, slid.y - next.y)).toBeLessThan(1);
      const farther = panCamera(next, PHONE, 0, -1e4);
      expect(farther.y).toBeLessThanOrEqual(Math.max(next.y, oceanRadius()));
      const nearer = zoomCamera(next, 1.001);
      expect(nearer.y).toBeCloseTo(next.y, 1);
    }
  });

  it("aucune place libre : la carte ne bouge pas", () => {
    const ground = { home, frame: PHONE, corners: CORNERS };
    expect(clearCamera(start, ground, low(PHONE, 40))).toBeNull();
  });
});

describe("la carte suit la hauteur de la fiche", () => {
  const watching = new Set<() => void>();
  const sheet = { offsetLeft: 0, offsetTop: 480, offsetWidth: 375, offsetHeight: 187 };

  beforeEach(() => {
    vi.stubGlobal("document", { querySelector: () => sheet });
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(private readonly tell: () => void) {}
        observe(): void {
          watching.add(this.tell);
          this.tell();
        }
        disconnect(): void {
          watching.delete(this.tell);
        }
      },
    );
  });
  afterEach(() => {
    watching.clear();
    vi.unstubAllGlobals();
  });

  it("le choix ne cache rien, la confirmation plus haute oui ; fermée, plus rien ne bouge", () => {
    let camera: WorldCamera = { x: 0, y: 0, span: 15 };
    const moves: WorldCamera[] = [];
    const view = {
      goal: () => camera,
      glide: (next: WorldCamera) => {
        camera = next;
        moves.push(next);
      },
    };
    const box = { left: 0, top: 92, width: PHONE.width, height: PHONE.height };
    const clip = { current: { getBoundingClientRect: () => box } as unknown as HTMLElement };
    const ground = { home: { x: 0, y: 0 }, frame: PHONE, corners: CORNERS };
    const mounted = mountLive(
      ({ isOpen }: { readonly isOpen: boolean }) => {
        useCellClear(view, ground, { isOpen, clip, aim: null, start: camera });
        return null;
      },
      { isOpen: false },
    );
    mounted.tree();
    expect(watching.size).toBe(0);
    mounted.set({ isOpen: true });
    mounted.tree();
    expect(moves).toEqual([]);
    Object.assign(sheet, { offsetTop: 334, offsetHeight: 333 });
    for (const tell of watching) tell();
    expect(moves).toHaveLength(1);
    expect(at(camera, PHONE, { x: 0, y: 0 }).y + 92 + REACH).toBeLessThanOrEqual(334);
    mounted.set({ isOpen: false });
    mounted.tree();
    expect(watching.size).toBe(0);
    expect(moves).toHaveLength(1);
  });
});
