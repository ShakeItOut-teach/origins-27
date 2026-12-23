import type { ScreenTools } from "./nearCamera";
import { screenBlocks } from "./nearCamera";
import { overlaps } from "./mapBoxes";
import type { Box } from "./mapBoxes";
import { nameBox } from "./oceanNames";
import { cellSize, project, rulerTicks } from "./worldView";
import type { RulerTick, ScreenPoint, WorldCamera, WorldFrame } from "./worldView";

export interface Anchored {
  readonly x: number;
  readonly y: number;
  readonly box: Box;
}

export interface LabelScene {
  readonly solid: readonly Anchored[];
  readonly tools: ScreenTools;
  readonly line: string;
  readonly zones: readonly { readonly outer: number; readonly label: string }[];
  readonly column: (value: number) => string;
  readonly row: (value: number) => string;
}

export interface Written extends ScreenPoint {
  readonly text: string;
}

const RULER_TOP = 12;
const RULER_LEFT = 6;
const RULER_CORNER = 32;
const TICK_HIGH = 20;
const LETTER_PX = 7.2;
const TICK_PAD = 12;
const LINE_LETTER = 6.8;
const LINE_PAD = 20;
const LINE_HIGH = 28;
const LINE_LIFT = 8;
const LINE_SIDES = 120;
const EDGE = 4;
const ARC_PX = 24;
const ARC_MAX = 0.35;

const tickWidth = (text: string): number => text.length * LETTER_PX + TICK_PAD;

export function solidBoxes(
  solid: readonly Anchored[],
  camera: WorldCamera,
  frame: WorldFrame,
): Box[] {
  const cell = cellSize(camera, frame);
  const [left, top] = [frame.width / 2 - camera.x * cell, frame.height / 2 - camera.y * cell];
  const seen: Box[] = [];
  for (const { x: column, y: row, box } of solid) {
    const { width, height } = box;
    const x = left + column * cell + box.x;
    if (x + width / 2 <= 0 || x - width / 2 >= frame.width) continue;
    const y = top + row * cell + box.y;
    if (y + height / 2 <= 0 || y - height / 2 >= frame.height) continue;
    seen.push({ x, y, width, height });
  }
  return seen;
}

export interface OceanShot {
  readonly camera: WorldCamera;
  readonly frame: WorldFrame;
  readonly solid: readonly Box[];
}

export const oceanShot = (
  scene: LabelScene,
  camera: WorldCamera,
  frame: WorldFrame,
): OceanShot => ({ camera, frame, solid: solidBoxes(scene.solid, camera, frame) });

export function lineBox(text: string, frame: WorldFrame): Box {
  const room = frame.width - LINE_SIDES;
  const wide = text.length * LINE_LETTER + LINE_PAD;
  const high = LINE_HIGH + (Math.ceil(wide / room) - 1) * TICK_HIGH;
  return {
    x: frame.width / 2,
    y: frame.height - LINE_LIFT - high / 2,
    width: Math.min(room, wide),
    height: high,
  };
}

function buttonBoxes(scene: LabelScene, frame: WorldFrame): Box[] {
  return screenBlocks(frame, scene.tools).buttons.map((box) => ({
    ...box,
    x: box.x + frame.width / 2,
    y: box.y + frame.height / 2,
  }));
}

export const writtenBox = ({ text, x, y }: Written): Box => nameBox(text, x, y);

const tickBox = ({ text, x, y }: Written): Box => ({
  x,
  y,
  width: tickWidth(text),
  height: TICK_HIGH,
});

function allTicks(scene: LabelScene, camera: WorldCamera, frame: WorldFrame): Written[] {
  const { columns, rows } = rulerTicks(camera, frame);
  const top = ({ value, at }: RulerTick): Written => ({
    text: scene.column(value),
    x: at,
    y: RULER_TOP,
  });
  const side = ({ value, at }: RulerTick): Written => {
    const text = scene.row(value);
    return { text, x: RULER_LEFT + tickWidth(text) / 2, y: at };
  };
  return [
    ...columns.map(top).filter(({ text, x }) => x - tickWidth(text) / 2 > 2 * RULER_LEFT),
    ...rows.map(side).filter(({ y }) => y > RULER_CORNER),
  ];
}

const hitsAny = (box: Box, others: readonly Box[]): boolean =>
  others.some((other) => overlaps(box, other));

export function shownTicks(
  scene: LabelScene,
  { camera, frame, solid }: OceanShot,
  names: readonly Written[],
): Written[] {
  const taken = [...solid, ...buttonBoxes(scene, frame), ...names.map(writtenBox)];
  return allTicks(scene, camera, frame).filter((tick) => !hitsAny(tickBox(tick), taken));
}

export function isLineCovered(
  scene: LabelScene,
  { frame, solid }: OceanShot,
  names: readonly Written[],
): boolean {
  const line = lineBox(scene.line, frame);
  return hitsAny(line, solid) || names.some((name) => overlaps(line, writtenBox(name)));
}

function* turns(reach: number): Generator<number> {
  const step = Math.min(ARC_MAX, ARC_PX / reach);
  yield 0;
  for (let turn = step; turn <= Math.PI; turn += step) {
    yield turn;
    yield -turn;
  }
}

const isInside = (box: Box, frame: WorldFrame): boolean =>
  box.x - box.width / 2 >= EDGE &&
  box.x + box.width / 2 <= frame.width - EDGE &&
  box.y - box.height / 2 >= EDGE &&
  box.y + box.height / 2 <= frame.height - EDGE;

export function farNames(scene: LabelScene, { camera, frame, solid }: OceanShot): Written[] {
  const cell = cellSize(camera, frame);
  const center = project(camera, frame, { x: 0, y: 0 });
  const facing = Math.hypot(camera.x, camera.y) < 1 ? -Math.PI / 2 : Math.atan2(camera.y, camera.x);
  const taken = [...solid, ...buttonBoxes(scene, frame), lineBox(scene.line, frame)];
  const ticks = allTicks(scene, camera, frame).map(tickBox);
  const names: Written[] = [];
  for (const { outer, label } of scene.zones) {
    if (label === "") continue;
    const reach = outer * cell;
    let best: Written | null = null;
    for (const turn of turns(reach)) {
      const x = center.x + Math.cos(facing + turn) * reach;
      const y = center.y + Math.sin(facing + turn) * reach;
      const spot = { text: label, x, y };
      const box = writtenBox(spot);
      if (!isInside(box, frame) || hitsAny(box, taken)) continue;
      const isClear = !hitsAny(box, ticks);
      if (isClear || best === null) best = spot;
      if (isClear) break;
    }
    if (best === null) continue;
    names.push(best);
    taken.push(writtenBox(best));
  }
  return names;
}
