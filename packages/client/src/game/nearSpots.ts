import { overlaps } from "./mapBoxes";
import type { Box } from "./mapBoxes";

export interface NearItem {
  readonly id: string;
  readonly angle: number;
  readonly band: number;
  readonly width: number;
  readonly height: number;
}

export interface NearRoom {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface NearSpot {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export type IsFree = (box: Box) => boolean;

export interface NearTries {
  readonly named: readonly IsFree[];
  readonly bare?: readonly IsFree[];
}

export const BARE_PX = 50;

const STEP = 6;
const FAR_PART = 1;
const PARTS = [0.5, 0.75, FAR_PART] as const;
const CROSSED_COST = 120;
const TURNS = 6;
const LOOSE = [0.12, Infinity] as const;

interface Reach {
  readonly wide: number;
  readonly high: number;
}

interface Wish {
  readonly size: { readonly width: number; readonly height: number };
  readonly room: NearRoom;
  readonly reach: Reach;
  readonly floor: number;
  readonly wanted: { readonly x: number; readonly y: number };
}

const howFar = (reach: Reach, spot: { readonly x: number; readonly y: number }): number =>
  Math.hypot(spot.x / reach.wide, spot.y / reach.high);

function nearestFree(wish: Wish, isFree: IsFree, loose: number): Box | null {
  const { size, room, wanted, reach } = wish;
  const [wide, high] = [(room.width - size.width) / 2, (room.height - size.height) / 2];
  let best: Box | null = null;
  let least = Infinity;
  for (let x = room.x - wide; x <= room.x + wide; x += STEP) {
    for (let y = room.y - high; y <= room.y + high; y += STEP) {
      const far = Math.hypot(x - wanted.x, y - wanted.y);
      if (far >= least || howFar(reach, { x, y }) < wish.floor - loose) continue;
      const box = { x, y, ...size };
      if (!isFree(box)) continue;
      best = box;
      least = far;
    }
  }
  return best;
}

interface Seat {
  readonly item: NearItem;
  readonly wanted: { readonly x: number; readonly y: number };
  readonly spot: Box;
}

const fits = (item: NearItem, spot: Box): boolean =>
  item.width <= spot.width && item.height <= spot.height;

function costOf(seats: readonly Seat[], reach: Reach): number {
  let cost = 0;
  for (const [index, { item, wanted, spot }] of seats.entries()) {
    cost += Math.hypot(spot.x - wanted.x, spot.y - wanted.y);
    for (const other of seats.slice(index + 1)) {
      const [near, far] = item.band < other.item.band ? [spot, other.spot] : [other.spot, spot];
      if (item.band !== other.item.band && howFar(reach, near) > howFar(reach, far)) {
        cost += CROSSED_COST;
      }
    }
  }
  return cost;
}

function untangle(start: readonly Seat[], reach: Reach): readonly Seat[] {
  let seats = start;
  let least = costOf(seats, reach);
  for (let turn = 0; turn < TURNS; turn += 1) {
    const before = least;
    for (const [i, one] of start.entries()) {
      for (const j of start.keys()) {
        const [a, b] = [seats[i], seats[j]];
        if (i >= j || a === undefined || b === undefined || one.item.id !== a.item.id) continue;
        if (!fits(a.item, b.spot) || !fits(b.item, a.spot)) continue;
        const swapped = seats.map((seat) =>
          seat === a ? { ...a, spot: b.spot } : seat === b ? { ...b, spot: a.spot } : seat,
        );
        const cost = costOf(swapped, reach);
        if (cost >= least) continue;
        seats = swapped;
        least = cost;
      }
    }
    if (least === before) break;
  }
  return seats;
}

export function nearSpots(
  items: readonly NearItem[],
  room: NearRoom,
  { named, bare = [] }: NearTries,
): ReadonlyMap<string, NearSpot> {
  const reach = { wide: (room.width - BARE_PX) / 2, high: (room.height - BARE_PX) / 2 };
  const seats: Seat[] = [];
  let floor = 0;
  let last = 0;
  let band = 0;
  const apart = (box: Box): boolean => !seats.some(({ spot }) => overlaps(box, spot));
  const found = (item: NearItem, wanted: Wish["wanted"]): Box | null => {
    const { width, height } = item;
    for (const { size, tries } of [
      { size: { width, height }, tries: named },
      { size: { width: BARE_PX, height: BARE_PX }, tries: [...named, ...bare] },
    ]) {
      for (const isFree of tries) {
        for (const loose of LOOSE) {
          const wish = { size, room, reach, floor, wanted };
          const spot = nearestFree(wish, (box) => apart(box) && isFree(box), loose);
          if (spot !== null) return spot;
        }
      }
    }
    return null;
  };
  for (const item of [...items].sort((a, b) => a.band - b.band)) {
    if (item.band !== band) floor = last;
    band = item.band;
    const part = PARTS[Math.min(item.band, PARTS.length - 1)] ?? FAR_PART;
    const wanted = {
      x: Math.cos(item.angle) * reach.wide * part,
      y: Math.sin(item.angle) * reach.high * part,
    };
    const spot = found(item, wanted) ?? { ...wanted, width: BARE_PX, height: BARE_PX };
    seats.push({ item, wanted, spot });
    last = Math.max(last, howFar(reach, spot));
  }
  return new Map(untangle(seats, reach).map(({ item, spot }) => [item.id, spot]));
}
