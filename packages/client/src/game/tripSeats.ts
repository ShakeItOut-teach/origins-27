import type { Box } from "./mapBoxes";
import { CELL_HALF } from "./tripRoad";
import type { Spot } from "./worldView";

export interface SeatPlan {
  readonly to: Spot;
  readonly facing: number;
  readonly count: number;
  readonly blocks: readonly Box[];
  readonly room: Box | null;
}

export interface Seat extends Spot {
  readonly side: number;
  readonly far: number;
}

const RINGS = [45, 71, 97, 123] as const;
const TURN = 0.1;
const TURNS = Math.floor(Math.PI / TURN);
const GAPS = [34, 28] as const;
const SHARED = 20;

const crossed = (box: Box, x: number, y: number): number =>
  Math.max(
    0,
    Math.min(
      box.width / 2 + CELL_HALF - Math.abs(x - box.x),
      box.height / 2 + CELL_HALF - Math.abs(y - box.y),
    ),
  );

function hidden({ to, blocks, room }: SeatPlan, seat: Seat): number {
  const [x, y] = [to.x + seat.x, to.y + seat.y];
  const over =
    room === null
      ? 0
      : Math.max(
          0,
          Math.abs(x - room.x) + CELL_HALF - room.width / 2,
          Math.abs(y - room.y) + CELL_HALF - room.height / 2,
        );
  return blocks.reduce((sum, box) => sum + crossed(box, x, y), over);
}

function ring(far: number, facing: number): Seat[] {
  return Array.from({ length: 2 * TURNS + 1 }, (_, index) => {
    const side = (index % 2 === 0 ? 1 : -1) * Math.ceil(index / 2) * TURN;
    const angle = facing + side;
    return { x: Math.cos(angle) * far, y: Math.sin(angle) * far, side, far };
  });
}

function pick(from: readonly Seat[], count: number, gap: number, start: readonly Seat[]): Seat[] {
  const picked = [...start];
  for (const seat of from) {
    if (picked.length >= count) break;
    if (picked.every((other) => Math.hypot(other.x - seat.x, other.y - seat.y) >= gap)) {
      picked.push(seat);
    }
  }
  return picked;
}

function around({ to, blocks }: SeatPlan): Box[] {
  const far = Math.max(...RINGS) + CELL_HALF;
  return blocks.filter(
    ({ x, y, width, height }) =>
      Math.abs(x - to.x) < far + width / 2 && Math.abs(y - to.y) < far + height / 2,
  );
}

export function seatsAround(whole: SeatPlan): readonly Seat[] {
  const plan = { ...whole, blocks: around(whole) };
  const { facing, count } = plan;
  const rings = RINGS.map((far) => ring(far, facing));
  const free = rings.map((seats) => seats.filter((seat) => hidden(plan, seat) === 0));
  let most: Seat[] = [];
  for (let used = 1; used <= rings.length; used += 1) {
    for (const gap of GAPS) {
      const picked = pick(free.slice(0, used).flat(), count, gap, []);
      if (picked.length === count) return picked;
      if (picked.length > most.length) most = picked;
    }
  }
  const worst = rings
    .flat()
    .map((seat) => ({ seat, cost: hidden(plan, seat) }))
    .sort((a, b) => a.cost - b.cost)
    .map(({ seat }) => seat);
  for (const gap of [SHARED, 0]) most = pick(worst, count, gap, most);
  return most;
}
