import type { Box } from "./mapBoxes";
import { overlaps } from "./mapBoxes";
import type { WorldCamera, WorldFrame } from "./worldView";
import { rulerTicks } from "./worldView";

const TOOL_PX = 56;
const LINE_ROOM = { width: 236, height: 40 } as const;
const TICK = { width: 46, height: 22 } as const;
const SHIFT_STEP = 8;
const SHIFT_MAX = 72;
const BUTTON_COST = 3;
const NAME_WEIGHT = 0.2;
const LINE_COST = 0.3;
const EDGE_COST = 0.1;
const PIXEL_COST = 0.005;

export interface ScreenTools {
  readonly tools: number;
  readonly zoom: number;
  readonly dock: number;
}

export interface ScreenBlocks {
  readonly buttons: readonly Box[];
  readonly line: Box;
}

export interface Shift {
  readonly x: number;
  readonly y: number;
  readonly cost: number;
}

export function screenBlocks(frame: WorldFrame, { tools, zoom, dock }: ScreenTools): ScreenBlocks {
  const [wide, high] = [frame.width / 2, frame.height / 2];
  const column = (x: number, y: number, count: number): Box => ({
    x: x * (wide - TOOL_PX / 2),
    y: y * (high - (count * TOOL_PX) / 2),
    width: TOOL_PX,
    height: count * TOOL_PX,
  });
  return {
    buttons: [column(1, -1, tools), column(1, 1, zoom), column(-1, 1, dock)],
    line: { x: 0, y: high - LINE_ROOM.height / 2, ...LINE_ROOM },
  };
}

export function tickBoxes(camera: WorldCamera, frame: WorldFrame): Box[] {
  const { columns, rows } = rulerTicks(camera, frame);
  const [wide, high] = [frame.width / 2, frame.height / 2];
  return [
    ...columns.map(({ at }) => ({ x: at - wide, y: TICK.height / 2 - high, ...TICK })),
    ...rows.map(({ at }) => ({ x: TICK.width / 2 - wide, y: at - high, ...TICK })),
  ];
}

export const slid = (box: Box, x: number, y: number): Box => ({
  ...box,
  x: box.x + x,
  y: box.y + y,
});

function gridShifts(): { readonly x: number; readonly y: number }[] {
  const found: { x: number; y: number }[] = [];
  for (let x = -SHIFT_MAX; x <= SHIFT_MAX; x += SHIFT_STEP) {
    for (let y = -SHIFT_MAX; y <= SHIFT_MAX; y += SHIFT_STEP) found.push({ x, y });
  }
  return found.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
}

const SHIFTS = gridShifts();

function costOf(box: Box, blocks: ScreenBlocks, frame: WorldFrame): number {
  if (blocks.buttons.some((block) => overlaps(box, block))) return BUTTON_COST;
  if (overlaps(box, blocks.line)) return LINE_COST;
  const across = Math.abs(box.x) * 2 + box.width > frame.width && Math.abs(box.x) * 2 < frame.width;
  const down =
    Math.abs(box.y) * 2 + box.height > frame.height && Math.abs(box.y) * 2 < frame.height;
  return across || down ? EDGE_COST : 0;
}

export function clearShift(
  crowd: { readonly rings: readonly Box[]; readonly labels: readonly Box[] },
  blocks: ScreenBlocks,
  frame: WorldFrame,
): Shift {
  const weighed = [
    ...crowd.rings.map((box) => ({ box, weight: 1 })),
    ...crowd.labels.map((box) => ({ box, weight: NAME_WEIGHT })),
  ];
  let best: Shift = { x: 0, y: 0, cost: Infinity };
  for (const { x, y } of SHIFTS) {
    let cost = PIXEL_COST * Math.hypot(x, y);
    for (const { box, weight } of weighed) {
      if (cost >= best.cost) break;
      cost += weight * costOf(slid(box, -x, -y), blocks, frame);
    }
    if (cost < best.cost) best = { x, y, cost };
  }
  return best;
}
