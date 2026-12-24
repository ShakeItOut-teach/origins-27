import { oceanRadius } from "@o27/core";
import { describe, expect, it } from "vitest";
import {
  between,
  cameraOn,
  cellSize,
  centerCamera,
  hasDrifted,
  inWindow,
  isAtStart,
  isTouchable,
  keepInside,
  keyZoomFactor,
  panCamera,
  project,
  rulerStep,
  rulerTicks,
  seenWindow,
  SPAN,
  unproject,
  wheelFactor,
  zoomCamera,
  ZOOM_STEP,
} from "./worldView";
import type { WorldCamera } from "./worldView";

const FRAME = { width: 375, height: 500 };
const CENTER: WorldCamera = { x: 0, y: 0, span: 30 };

describe("la caméra de l'océan", () => {
  it("une case de l'écran se retrouve dans l'océan, et l'inverse", () => {
    const camera = { x: -40, y: 25, span: 24 };
    const point = project(camera, FRAME, { x: -36, y: 20 });
    const back = unproject(camera, FRAME, point);
    expect(back.x).toBeCloseTo(-36);
    expect(back.y).toBeCloseTo(20);
    expect(project(camera, FRAME, camera)).toEqual({ x: 187.5, y: 250 });
  });

  it("glisser suit le doigt : le point tenu reste dessous", () => {
    const held = unproject(CENTER, FRAME, { x: 200, y: 300 });
    const moved = panCamera(CENTER, FRAME, 40, -25);
    const now = project(moved, FRAME, held);
    expect(now.x).toBeCloseTo(240);
    expect(now.y).toBeCloseTo(275);
  });

  it("pincer grossit autour des doigts, entre deux bornes", () => {
    const around = { x: 90, y: 410 };
    const held = unproject(CENTER, FRAME, around);
    const near = zoomCamera(CENTER, 0.6, FRAME, around);
    const now = project(near, FRAME, held);
    expect(near.span).toBeCloseTo(18);
    expect(now.x).toBeCloseTo(90);
    expect(now.y).toBeCloseTo(410);
    expect(zoomCamera(CENTER, 0.001).span).toBe(SPAN.min);
    expect(zoomCamera(CENTER, 1000).span).toBe(SPAN.max);
  });

  it("dézoomé au maximum, l'océan entier tient à l'écran, au centre", () => {
    const far = keepInside({ x: 90, y: -90, span: SPAN.max });
    expect(far.x).toBeCloseTo(0);
    expect(far.y).toBeCloseTo(0);
    for (const spot of [
      { x: oceanRadius(), y: 0 },
      { x: -oceanRadius(), y: 0 },
    ]) {
      const at = project(far, FRAME, spot).x;
      expect(at).toBeGreaterThanOrEqual(0);
      expect(at).toBeLessThanOrEqual(FRAME.width);
    }
  });

  it("on ne se perd jamais hors de l'océan", () => {
    const lost = panCamera(CENTER, FRAME, -1e6, 1e6);
    expect(Math.abs(lost.x)).toBeLessThanOrEqual(oceanRadius() + SPAN.start);
    expect(Math.abs(lost.y)).toBeLessThanOrEqual(oceanRadius() + SPAN.start);
    expect(centerCamera(CENTER, { x: 12, y: -40 })).toEqual({ x: 12, y: -40, span: 30 });
  });

  it("revenir à sa cellule marche aussi de tout loin : la vue se rapproche s'il le faut", () => {
    const home = { x: -98, y: 79 };
    const far = { x: 0, y: 0, span: SPAN.max };
    expect(cameraOn(far, home)).toEqual({ ...home, span: SPAN.start });
    expect(cameraOn({ ...far, span: 30 }, home)).toEqual({ ...home, span: 30 });
    expect(cameraOn(far, home, 16)).toEqual({ ...home, span: 16 });
  });

  it("un doigt ne vise un être que si les cases sont assez grandes", () => {
    expect(isTouchable({ ...CENTER, span: SPAN.start }, FRAME)).toBe(true);
    expect(isTouchable({ ...CENTER, span: SPAN.max }, FRAME)).toBe(false);
    expect(cellSize(CENTER, FRAME)).toBe(12.5);
  });

  it("la molette : un cran par cran, un pavé tactile avance peu à peu, l'horizontal ne grossit rien", () => {
    const turn = (deltaY: number, ctrlKey = false): number => wheelFactor({ deltaY, ctrlKey });
    expect(turn(0)).toBe(1);
    expect(turn(100)).toBeCloseTo(1.15);
    expect(turn(-100)).toBeCloseTo(1 / 1.15);
    expect(turn(4)).toBeGreaterThan(1);
    expect(turn(4)).toBeLessThan(1.01);
    expect(turn(1000)).toBeCloseTo(1.15);
    expect(turn(4, true)).toBeGreaterThan(1.05);
  });

  it("+ (ou =) s'approche d'un cran, − recule d'un cran ; une autre touche ne fait rien", () => {
    expect(keyZoomFactor("+")).toBe(1 / ZOOM_STEP);
    expect(keyZoomFactor("=")).toBe(1 / ZOOM_STEP);
    expect(keyZoomFactor("-")).toBe(ZOOM_STEP);
    expect(keyZoomFactor("a")).toBeNull();
  });

  it("glisser sans grossir quitte la vue de départ", () => {
    const start = { x: -40, y: 25, span: 14 };
    const cell = cellSize(start, FRAME);
    expect(isAtStart(start, start, FRAME)).toBe(true);
    expect(isAtStart({ ...start, x: start.x + 0.5 / cell }, start, FRAME)).toBe(true);
    expect(isAtStart(panCamera(start, FRAME, 150, 0), start, FRAME)).toBe(false);
    expect(isAtStart(panCamera(start, FRAME, 0, 3), start, FRAME)).toBe(false);
    expect(isAtStart(zoomCamera(start, 1.05), start, FRAME)).toBe(false);
  });

  it("s'approcher ne replace pas tout à chaque pas", () => {
    const zoomed = (factor: number): boolean =>
      hasDrifted(CENTER, zoomCamera(CENTER, factor), FRAME);
    expect(zoomed(1 / 1.2)).toBe(false);
    expect(zoomed(1 / 1.35)).toBe(true);
    expect(zoomed(1.05)).toBe(false);
    expect(zoomed(1.09)).toBe(true);
    expect(hasDrifted(CENTER, panCamera(CENTER, FRAME, 40, 0), FRAME)).toBe(false);
    expect(hasDrifted(CENTER, panCamera(CENTER, FRAME, 90, 0), FRAME)).toBe(true);
  });

  it("un trajet de caméra part d'où elle est et arrive où on l'envoie", () => {
    const to = { x: 60, y: -20, span: 60 };
    expect(between(CENTER, to, 0)).toEqual(CENTER);
    const end = between(CENTER, to, 1);
    expect(end.x).toBeCloseTo(60);
    expect(end.span).toBeCloseTo(60);
  });
});

describe("les repères au bord", () => {
  it("les coordonnées tombent sur des multiples du pas, dans la vue seulement", () => {
    const { step, columns, rows } = rulerTicks({ x: 3, y: -7, span: 20 }, FRAME);
    expect(step).toBe(5);
    for (const { value } of [...columns, ...rows]) expect(Math.abs(value % step)).toBe(0);
    for (const { at } of columns) {
      expect(at).toBeGreaterThanOrEqual(0);
      expect(at).toBeLessThanOrEqual(FRAME.width);
    }
    expect(columns.length).toBeGreaterThan(1);
  });

  it("de loin, le pas s'écarte ; un écran sans taille n'a pas de repère", () => {
    expect(rulerStep({ ...CENTER, span: SPAN.max })).toBeGreaterThan(rulerStep(CENTER));
    const none = rulerTicks(CENTER, { width: 0, height: 0 });
    expect(none.columns).toEqual([]);
    expect(none.rows).toEqual([]);
  });

  it("la fenêtre vue laisse dehors ce qui est loin (F-16)", () => {
    const seen = seenWindow(CENTER, FRAME, 0);
    expect(inWindow(seen, { x: 14, y: 19 })).toBe(true);
    expect(inWindow(seen, { x: 16, y: 0 })).toBe(false);
    expect(inWindow(seen, { x: 0, y: -21 })).toBe(false);
  });
});
