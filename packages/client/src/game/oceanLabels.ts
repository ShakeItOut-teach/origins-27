import type { ScreenTools } from "./nearCamera";
import { lineBox, screenBlocks } from "./nearCamera";
import { LETTER_PX, overlaps } from "./mapBoxes";
import type { Box } from "./mapBoxes";
import { nameBox } from "./oceanNames";
import type { NameWords } from "./oceanNames";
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
  readonly line: readonly string[];
  readonly zones: readonly (NameWords & { readonly outer: number })[];
  readonly column: (value: number) => string;
  readonly row: (value: number) => string;
}

export type Written = ScreenPoint & NameWords;

const RULER_TOP = 12;
const RULER_LEFT = 6;
const RULER_CORNER = 32;
const TICK_HIGH = 20;
const TICK_PAD = 12;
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

export function buttonBoxes(scene: LabelScene, frame: WorldFrame): Box[] {
  return screenBlocks(frame, scene.tools, scene.line).buttons.map((box) => ({
    ...box,
    x: box.x + frame.width / 2,
    y: box.y + frame.height / 2,
  }));
}

export const writtenBox = (name: Written): Box => nameBox(name, name.x, name.y);

const tickBox = ({ fact, x, y }: Written): Box => ({
  x,
  y,
  width: tickWidth(fact),
  height: TICK_HIGH,
});

function allTicks(scene: LabelScene, camera: WorldCamera, frame: WorldFrame): Written[] {
  const { columns, rows } = rulerTicks(camera, frame);
  const top = ({ value, at }: RulerTick): Written => ({
    text: "",
    fact: scene.column(value),
    x: at,
    y: RULER_TOP,
  });
  const side = ({ value, at }: RulerTick): Written => {
    const fact = scene.row(value);
    return { text: "", fact, x: RULER_LEFT + tickWidth(fact) / 2, y: at };
  };
  return [
    ...columns.map(top).filter(({ fact, x }) => x - tickWidth(fact) / 2 > 2 * RULER_LEFT),
    ...rows.map(side).filter(({ y }) => y > RULER_CORNER),
  ];
}

export const hitsAny = (box: Box, others: readonly Box[]): boolean =>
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

export const isInside = (box: Box, frame: WorldFrame): boolean =>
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
  for (const { outer, text, fact } of scene.zones) {
    const reach = outer * cell;
    let best: Written | null = null;
    for (const turn of turns(reach)) {
      const x = center.x + Math.cos(facing + turn) * reach;
      const y = center.y + Math.sin(facing + turn) * reach;
      const spot = { text, fact, x, y };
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
