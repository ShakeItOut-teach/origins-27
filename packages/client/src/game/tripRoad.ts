import type { Box } from "./mapBoxes";
import { FULL, mix } from "./numbers";
import type { Spot } from "./worldView";

export interface RoadDot extends Spot {
  readonly run: number;
  readonly turn: number;
  readonly fit: number;
}

export interface Road {
  readonly cell: number;
  readonly long: number;
  readonly turn: number;
  readonly to: Spot;
  readonly dots: readonly RoadDot[];
}

export interface RoadPlace {
  x: number;
  y: number;
  turn: number;
  fit: number;
}

export interface RoadChange {
  readonly road: Road;
  readonly before: Road | null;
  readonly part: number;
}

export interface RoadPlan {
  readonly to: Spot;
  readonly cell: number;
  readonly half: number;
  readonly blocks: readonly Box[];
  readonly label: Box | null;
  readonly taken: readonly Spot[];
  readonly room: Box | null;
}

export const TRIP_CLEAR = 64;
export const TRIP_STOP = 36;
export const CELL_HALF = 14;

const STEP = 12;
const LEAST_STEPS = 8;
const MOST_STEPS = 160;
const LANE = 12;
const LANES = 14;
const SLOPE = 2;
const HARD = 24;
const HARD_COST = 40;
const CROSS_COST = 500;
const HARD_DEPTH = 4;
const SOFT_COST = 14;
const BEND_COST = 3;
const SIDE_COST = 0.3;
const TAKEN_REACH = 30;
const TAKEN_COST = 10;
const AT_HOME = 52;
const AT_TARGET = 44;
const AT_LABEL = 20;
const PULLS = 80;
const SOFTENS = 8;
const FIT_LEAST = 0.15;
const FIT_AROUND = 6;
const EASE = 0.01;
const NONE: readonly never[] = [];

export const turnBetween = (from: number, to: number): number => {
  const gap = (to - from) / FULL + 0.5;
  return (gap - Math.floor(gap) - 0.5) * FULL;
};

interface Ground {
  readonly plan: RoadPlan;
  readonly long: number;
  readonly along: Spot;
  readonly count: number;
  readonly soft: number;
  readonly near: readonly (readonly Box[])[];
  readonly taken: readonly (readonly Spot[])[];
}

const outside = (box: Box, x: number, y: number): number => {
  const left = Math.max(0, Math.abs(x - box.x) - box.width / 2);
  const top = Math.max(0, Math.abs(y - box.y) - box.height / 2);
  return Math.hypot(left, top);
};

function boxCost(box: Box, x: number, y: number, soft: number): number {
  const inX = box.width / 2 + soft - Math.abs(x - box.x);
  const inY = box.height / 2 + soft - Math.abs(y - box.y);
  const depth = Math.min(inX, inY);
  if (depth <= 0) return 0;
  const rim = soft - HARD;
  return depth > rim
    ? SOFT_COST + HARD_COST + HARD_DEPTH * (depth - rim) + (depth > soft ? CROSS_COST : 0)
    : (SOFT_COST * depth) / rim;
}

function roomLeft(room: Box | null, x: number, y: number): number {
  if (room === null) return Infinity;
  return Math.min(room.width / 2 - Math.abs(x - room.x), room.height / 2 - Math.abs(y - room.y));
}

function spotCost(ground: Ground, step: number, side: number): number {
  const { plan, along, long, count, soft } = ground;
  const run = (step * long) / count;
  if (run < AT_HOME) return 0;
  const x = along.x * run - along.y * side;
  const y = along.y * run + along.x * side;
  let cost = 0;
  const left = roomLeft(plan.room, x, y);
  if (left < soft) cost += left < HARD ? HARD_COST + HARD_DEPTH * (HARD - left) : SOFT_COST;
  for (const { x: takenX, y: takenY } of ground.taken[step] ?? NONE) {
    if (Math.hypot(x - takenX, y - takenY) < TAKEN_REACH) {
      cost += TAKEN_COST;
      break;
    }
  }
  if (plan.label !== null && long - run > AT_LABEL) {
    cost += boxCost(plan.label, x, y, soft);
  }
  if (long - run < AT_TARGET) return cost;
  for (const box of ground.near[step] ?? NONE) cost += boxCost(box, x, y, soft);
  return cost;
}

function nearBlocks({ blocks }: RoadPlan, along: Spot, long: number): Box[] {
  const wide = LANES * LANE + 2 * HARD;
  return blocks.filter((box) => {
    const reach = Math.hypot(box.width, box.height) / 2;
    const run = box.x * along.x + box.y * along.y;
    const side = box.y * along.x - box.x * along.y;
    return run > -reach && run < long + reach && Math.abs(side) < wide + reach;
  });
}

function byStep<T extends Spot>(
  spots: readonly T[],
  { along, long, count }: Pick<Ground, "along" | "long" | "count">,
  reachOf: (spot: T) => number,
): T[][] {
  const steps = Array.from({ length: count + 1 }, (): T[] => []);
  for (const spot of spots) {
    const run = spot.x * along.x + spot.y * along.y;
    const reach = reachOf(spot);
    const first = Math.max(0, Math.floor(((run - reach) * count) / long));
    const last = Math.min(count, Math.ceil(((run + reach) * count) / long));
    for (let step = first; step <= last; step += 1) steps[step]?.push(spot);
  }
  return steps;
}

function groundOf(plan: RoadPlan): Ground {
  const { to, half, taken } = plan;
  const long = Math.max(1, Math.hypot(to.x, to.y));
  const along = { x: to.x / long, y: to.y / long };
  const count = Math.max(LEAST_STEPS, Math.min(MOST_STEPS, Math.ceil(long / STEP)));
  const soft = Math.max(HARD + 1, half);
  const steps = { along, long, count };
  return {
    plan,
    soft,
    ...steps,
    near: byStep(nearBlocks(plan, along, long), steps, ({ width, height }) =>
      Math.hypot(width / 2 + soft, height / 2 + soft),
    ),
    taken: byStep(taken, steps, () => TAKEN_REACH),
  };
}

function bestLanes(ground: Ground): number[] {
  const { count } = ground;
  const wide = 2 * LANES + 1;
  let costs = Array.from({ length: wide }, (_, lane) => (lane === LANES ? 0 : Infinity));
  const from: number[][] = [];
  for (let step = 1; step <= count; step += 1) {
    const before: number[] = [];
    const next = costs.map((_, lane) => {
      let [least, best] = [Infinity, lane];
      for (let bend = -SLOPE; bend <= SLOPE; bend += 1) {
        const cost = (costs[lane + bend] ?? Infinity) + BEND_COST * Math.abs(bend);
        if (cost < least) [least, best] = [cost, lane + bend];
      }
      before.push(best);
      if (least === Infinity) return Infinity;
      const side = (lane - LANES) * LANE;
      const own = spotCost(ground, step, side);
      return least + own + SIDE_COST * Math.abs(lane - LANES);
    });
    from.push(before);
    costs = next;
  }
  const lanes = [LANES];
  for (const before of from.reverse()) lanes.push(before[lanes.at(-1) ?? LANES] ?? LANES);
  return lanes.reverse().map((lane) => (lane - LANES) * LANE);
}

function tightened(ground: Ground, start: readonly number[]): number[] {
  const sides = [...start];
  const count = sides.length - 1;
  const at = (index: number): number => sides[index] ?? 0;
  for (let pull = 0; pull < PULLS; pull += 1) {
    for (let index = 1; index < count; index += 1) {
      const wish = (at(index - 1) + at(index + 1)) / 2;
      if (spotCost(ground, index, wish) <= spotCost(ground, index, at(index)) + EASE) {
        sides[index] = wish;
      }
    }
  }
  for (let turn = 0; turn < SOFTENS; turn += 1) {
    const was = [...sides];
    for (let index = 1; index < count; index += 1) {
      const own = was[index] ?? 0;
      const wish = ((was[index - 1] ?? 0) + 2 * own + (was[index + 1] ?? 0)) / 4;
      const isWorse = spotCost(ground, index, wish) > spotCost(ground, index, own) + SOFT_COST;
      if (!isWorse) sides[index] = wish;
    }
  }
  return sides;
}

function fits(ground: Ground, spots: readonly Spot[]): number[] {
  const { plan, long, near } = ground;
  const count = spots.length - 1;
  const free = spots.map(({ x, y }, index) => {
    const run = (index * long) / count;
    if (run < AT_HOME || long - run < AT_TARGET) return plan.half;
    const walls = (near[index] ?? NONE).map((box) => outside(box, x, y));
    return Math.max(0, Math.min(plan.half, roomLeft(plan.room, x, y), ...walls));
  });
  const wide = Math.max(1, plan.half - CELL_HALF);
  return free.map((_, index) => {
    const around = free.slice(Math.max(0, index - FIT_AROUND), index + FIT_AROUND + 1);
    const mean = around.reduce((sum, one) => sum + one, 0) / around.length;
    return Math.max(FIT_LEAST, Math.min(1, (mean - CELL_HALF) / wide));
  });
}

export function roadTo(plan: RoadPlan): Road {
  const { to, cell } = plan;
  const ground = groundOf(plan);
  const { long, along, count } = ground;
  const turn = Math.atan2(to.y, to.x);
  const isOpen =
    plan.label === null &&
    plan.taken.length === 0 &&
    ground.near.every((boxes) => boxes.length === 0);
  const sides = isOpen
    ? Array.from({ length: count + 1 }, () => 0)
    : tightened(ground, bestLanes(ground));
  const spots = sides.map((side, index) => {
    const run = (index * long) / count;
    return { x: along.x * run - along.y * side, y: along.y * run + along.x * side };
  });
  const narrow = fits(ground, spots);
  let run = 0;
  const dots = spots.map(({ x, y }, index): RoadDot => {
    const before = spots[index - 1] ?? { x, y };
    const [a, b] = [spots[index - 1] ?? { x, y }, spots[index + 1] ?? { x, y }];
    run += Math.hypot(x - before.x, y - before.y);
    return { x, y, run, turn: Math.atan2(b.y - a.y, b.x - a.x), fit: narrow[index] ?? 1 };
  });
  return { cell, long: run, turn, to, dots };
}

export function alongRoad(road: Road, part: number, into: RoadPlace): RoadPlace {
  const { dots, long } = road;
  const run = Math.max(0, Math.min(1, part)) * long;
  let low = 0;
  let high = dots.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if ((dots[middle]?.run ?? 0) <= run) low = middle;
    else high = middle;
  }
  const from = dots[low];
  const to = dots[high];
  if (from === undefined || to === undefined) return into;
  const k = to.run === from.run ? 0 : (run - from.run) / (to.run - from.run);
  into.x = mix(from.x, to.x, k);
  into.y = mix(from.y, to.y, k);
  into.turn = from.turn + turnBetween(from.turn, to.turn) * k;
  into.fit = mix(from.fit, to.fit, k);
  return into;
}

export function alongShift(
  { road, before, part }: RoadChange,
  along: number,
  cell: number,
  into: RoadPlace,
): void {
  alongRoad(road, along, into);
  into.x *= cell / road.cell;
  into.y *= cell / road.cell;
  if (before === null || part >= 1) return;
  const { x, y } = into;
  alongRoad(before, along, into);
  into.x = mix((into.x * cell) / before.cell, x, part);
  into.y = mix((into.y * cell) / before.cell, y, part);
}

export function groupAlong(long: number, reach: number): number {
  const from = Math.min(TRIP_CLEAR, long / 2);
  return from + reach * Math.max(0, long - from - TRIP_STOP);
}
