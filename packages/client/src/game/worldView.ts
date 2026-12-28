import { oceanRadius } from "@o27/core";
import { mix } from "./numbers";

export interface WorldCamera {
  readonly x: number;
  readonly y: number;
  readonly span: number;
}

export interface WorldFrame {
  readonly width: number;
  readonly height: number;
}

export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

export interface Spot {
  readonly x: number;
  readonly y: number;
}

const EDGE = oceanRadius();

export const SPAN = { min: 12, start: 20, max: 2 * EDGE + 12 } as const;

export const TOUCH_CELL = 8;

const START_CELL = 26;

const OVERSHOOT = 0.5;

export const ZOOM_STEP = 1.6;
const WHEEL_STEP = 1.15;
const WHEEL_NOTCH = 100;
const PINCH_GAIN = 10;

const clamp = (value: number, low: number, high: number): number =>
  Math.max(low, Math.min(high, value));

function limitAt(span: number): number {
  const slack = Math.max(0, Math.min(span, 2 * EDGE - span));
  return Math.max(0, EDGE - span / 2) + OVERSHOOT * slack;
}

export function keepInside(camera: WorldCamera, from: WorldCamera = camera): WorldCamera {
  const [limit, was] = [limitAt(camera.span), limitAt(from.span)];
  const kept = (at: number, before: number): number => {
    const reach = from === camera ? limit : limit + Math.max(0, Math.abs(before) - was);
    return clamp(at, -reach, reach);
  };
  return { ...camera, x: kept(camera.x, from.x), y: kept(camera.y, from.y) };
}

export function cellSize(camera: WorldCamera, frame: WorldFrame): number {
  return Math.min(frame.width, frame.height) / camera.span;
}

export function startSpan(frame: WorldFrame): number {
  return clamp(Math.min(frame.width, frame.height) / START_CELL, SPAN.min, SPAN.start);
}

export function isTouchable(camera: WorldCamera, frame: WorldFrame): boolean {
  return cellSize(camera, frame) >= TOUCH_CELL;
}

export function project(camera: WorldCamera, frame: WorldFrame, spot: Spot): ScreenPoint {
  const cell = cellSize(camera, frame);
  return {
    x: frame.width / 2 + (spot.x - camera.x) * cell,
    y: frame.height / 2 + (spot.y - camera.y) * cell,
  };
}

export function unproject(camera: WorldCamera, frame: WorldFrame, point: ScreenPoint): Spot {
  const cell = cellSize(camera, frame);
  return {
    x: camera.x + (point.x - frame.width / 2) / cell,
    y: camera.y + (point.y - frame.height / 2) / cell,
  };
}

export function zoomCamera(
  camera: WorldCamera,
  factor: number,
  frame?: WorldFrame,
  around?: ScreenPoint,
): WorldCamera {
  const span = clamp(camera.span * factor, SPAN.min, SPAN.max);
  if (frame === undefined || around === undefined) return keepInside({ ...camera, span }, camera);
  const under = unproject(camera, frame, around);
  const cell = cellSize({ ...camera, span }, frame);
  const next = {
    x: under.x - (around.x - frame.width / 2) / cell,
    y: under.y - (around.y - frame.height / 2) / cell,
    span,
  };
  return keepInside(next, camera);
}

export function wheelFactor(wheel: { readonly deltaY: number; readonly ctrlKey: boolean }): number {
  const notches = (wheel.deltaY / WHEEL_NOTCH) * (wheel.ctrlKey ? PINCH_GAIN : 1);
  return WHEEL_STEP ** clamp(notches, -1, 1);
}

export function keyZoomFactor(key: string): number | null {
  if (key === "+" || key === "=") return 1 / ZOOM_STEP;
  return key === "-" ? ZOOM_STEP : null;
}

export function panCamera(
  camera: WorldCamera,
  frame: WorldFrame,
  dx: number,
  dy: number,
): WorldCamera {
  const cell = cellSize(camera, frame);
  return keepInside({ ...camera, x: camera.x - dx / cell, y: camera.y - dy / cell }, camera);
}

export function centerCamera(camera: WorldCamera, spot: Spot): WorldCamera {
  return keepInside({ ...camera, x: spot.x, y: spot.y });
}

export function cameraOn(camera: WorldCamera, spot: Spot, span?: number): WorldCamera {
  const at = centerCamera({ ...camera, span: span ?? camera.span }, spot);
  const missed = Math.hypot(at.x - spot.x, at.y - spot.y);
  return missed <= 1 || span !== undefined
    ? at
    : centerCamera({ ...camera, span: SPAN.start }, spot);
}

export function isAtStart(camera: WorldCamera, start: WorldCamera, frame: WorldFrame): boolean {
  const near = 1 / cellSize(start, frame);
  return (
    Math.abs(camera.x - start.x) <= near &&
    Math.abs(camera.y - start.y) <= near &&
    Math.abs(camera.span - start.span) <= near
  );
}

export function between(from: WorldCamera, to: WorldCamera, part: number): WorldCamera {
  return {
    x: mix(from.x, to.x, part),
    y: mix(from.y, to.y, part),
    span: from.span * (to.span / from.span) ** part,
  };
}

export interface RulerTick {
  readonly value: number;
  readonly at: number;
}

const RULER_STEPS = [5, 10, 20, 50] as const;
const RULER_MAX = 6;

export function rulerStep(camera: WorldCamera): number {
  return RULER_STEPS.find((step) => camera.span / step < RULER_MAX) ?? RULER_STEPS[3];
}

function ticksAlong(center: number, size: number, cell: number, step: number): RulerTick[] {
  const half = size / 2 / cell;
  const ticks: RulerTick[] = [];
  const first = Math.ceil((center - half) / step) * step;
  for (let value = first; value <= center + half; value += step) {
    ticks.push({ value: value === 0 ? 0 : value, at: size / 2 + (value - center) * cell });
  }
  return ticks;
}

export interface Ruler {
  readonly step: number;
  readonly columns: readonly RulerTick[];
  readonly rows: readonly RulerTick[];
}

export function rulerTicks(camera: WorldCamera, frame: WorldFrame): Ruler {
  const step = rulerStep(camera);
  const cell = cellSize(camera, frame);
  if (cell <= 0) return { step, columns: [], rows: [] };
  return {
    step,
    columns: ticksAlong(camera.x, frame.width, cell, step),
    rows: ticksAlong(camera.y, frame.height, cell, step),
  };
}

export interface Window {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

export function seenWindow(camera: WorldCamera, frame: WorldFrame, margin: number): Window {
  const cell = cellSize(camera, frame);
  const wide = cell > 0 ? (frame.width / cell) * (0.5 + margin) : 0;
  const high = cell > 0 ? (frame.height / cell) * (0.5 + margin) : 0;
  return {
    left: camera.x - wide,
    right: camera.x + wide,
    top: camera.y - high,
    bottom: camera.y + high,
  };
}

export function inWindow(window: Window, spot: Spot): boolean {
  return (
    spot.x >= window.left &&
    spot.x <= window.right &&
    spot.y >= window.top &&
    spot.y <= window.bottom
  );
}

const DRIFT = 0.18;
const DRIFT_OUT = 1.08;
const DRIFT_IN = 1.3;

export function hasDrifted(from: WorldCamera, to: WorldCamera, frame: WorldFrame): boolean {
  const ratio = to.span / from.span;
  if (ratio > DRIFT_OUT || ratio < 1 / DRIFT_IN) return true;
  const cell = cellSize(to, frame);
  return (
    Math.abs(to.x - from.x) * cell > frame.width * DRIFT ||
    Math.abs(to.y - from.y) * cell > frame.height * DRIFT
  );
}
