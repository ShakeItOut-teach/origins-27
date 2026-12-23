import type { WorldFrame } from "./worldView";
import { overlaps } from "./mapBoxes";
import type { Box } from "./mapBoxes";

export interface DropItem {
  readonly id: string;
  readonly angle: number;
  readonly band: number;
}

export interface DropSpot {
  readonly x: number;
  readonly y: number;
}

export const DROP_SLOT = { width: 88, height: 92 } as const;
export const DROP_CENTER: Box = { x: 0, y: 0, width: 108, height: 108 };
const FAR_BAND = 0.96;
const BANDS = [0.42, 0.68, FAR_BAND] as const;
const EDGE_PX = 4;
const SLACK = 0.9;

interface Slot extends DropSpot {
  readonly slackX: number;
  readonly slackY: number;
}

function slotsIn(frame: WorldFrame, taken: readonly Box[]): Slot[] {
  const width = frame.width - 2 * EDGE_PX;
  const height = frame.height - 2 * EDGE_PX;
  const columns = Math.max(1, Math.floor(width / DROP_SLOT.width));
  const rows = Math.max(1, Math.floor(height / DROP_SLOT.height));
  const wide = width / columns;
  const high = height / rows;
  const slots: Slot[] = [];
  for (let column = 0; column < columns; column += 1) {
    for (let row = 0; row < rows; row += 1) {
      const x = EDGE_PX + (column + 0.5) * wide;
      const y = EDGE_PX + (row + 0.5) * high;
      const box = { x, y, ...DROP_SLOT };
      if (taken.some((other) => overlaps(box, other))) continue;
      slots.push({
        x,
        y,
        slackX: Math.max(0, ((wide - DROP_SLOT.width) / 2) * SLACK),
        slackY: Math.max(0, ((high - DROP_SLOT.height) / 2) * SLACK),
      });
    }
  }
  return slots;
}

const toward = (wanted: number, slot: number, slack: number): number =>
  Math.max(slot - slack, Math.min(slot + slack, wanted));

function wantedSpot(item: DropItem, frame: WorldFrame): DropSpot {
  const part = BANDS[Math.min(item.band, BANDS.length - 1)] ?? FAR_BAND;
  const reachX = (frame.width - DROP_SLOT.width) / 2;
  const reachY = (frame.height - DROP_SLOT.height) / 2;
  return {
    x: frame.width / 2 + Math.cos(item.angle) * reachX * part,
    y: frame.height / 2 + Math.sin(item.angle) * reachY * part,
  };
}

export function dropLayout(
  items: readonly DropItem[],
  frame: WorldFrame,
  corners: readonly Box[],
): ReadonlyMap<string, DropSpot> {
  const center = { ...DROP_CENTER, x: frame.width / 2, y: frame.height / 2 };
  const taken = [center, ...corners];
  const free = slotsIn(frame, taken);
  const placed = new Map<string, DropSpot>();
  for (const item of [...items].sort((a, b) => a.band - b.band)) {
    const wanted = wantedSpot(item, frame);
    let best = -1;
    let least = Infinity;
    for (const [index, slot] of free.entries()) {
      const far = Math.hypot(slot.x - wanted.x, slot.y - wanted.y);
      if (far >= least) continue;
      least = far;
      best = index;
    }
    const slot = free[best];
    if (slot === undefined) {
      placed.set(item.id, wanted);
      continue;
    }
    free.splice(best, 1);
    const nearer = {
      x: toward(wanted.x, slot.x, slot.slackX),
      y: toward(wanted.y, slot.y, slot.slackY),
    };
    const blocked = taken.some((other) => overlaps({ ...nearer, ...DROP_SLOT }, other));
    placed.set(item.id, blocked ? { x: slot.x, y: slot.y } : nearer);
  }
  return placed;
}
