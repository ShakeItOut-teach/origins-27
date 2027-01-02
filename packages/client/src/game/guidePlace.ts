import type { Span } from "./tutorialReveal";

export const GUIDE_SIZE = 52;
const SHAPE_UNITS = 32;
const TIP_UNITS = 15.9;
const LEAN = -35;
const BODY: readonly (readonly [along: number, radius: number])[] = [
  [-9.5, 8],
  [-3, 8],
  [3.5, 5],
  [8, 4],
  [12.5, 4],
  [17.5, 4],
];
const INSETS = [9, 5, 0, -6];
const ACROSS = Array.from({ length: 17 }, (_, rank) => rank / 16);
const DOWN = [0, 0.5, 1];
const ANGLES = Array.from({ length: 24 }, (_, rank) => rank * 15);
const OUTSIDE = 10_000;
const FAR = 0.02;
const KEPT = 3;

export const WEIGHT = { part: 1_000, text: 60, own: 400 } as const;
const BESIDE = 3;

export interface Block {
  readonly box: Span;
  readonly weight: number;
}

export interface Place {
  readonly x: number;
  readonly y: number;
  readonly turn: number;
}

export interface Ground {
  readonly target: Span;
  readonly blocks: readonly Block[];
  readonly room: Span;
  readonly round?: boolean;
  readonly size?: number;
}

interface Disc {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

function heading(turn: number): { readonly x: number; readonly y: number } {
  const angle = ((turn + LEAN) * Math.PI) / 180;
  return { x: Math.sin(angle), y: -Math.cos(angle) };
}

export function bodyAt({ x, y, turn }: Place, size = GUIDE_SIZE): readonly Disc[] {
  const way = heading(turn);
  const unit = size / SHAPE_UNITS;
  return BODY.map(([along, radius]) => ({
    x: x - way.x * along * unit,
    y: y - way.y * along * unit,
    r: radius * unit,
  }));
}

const meets = ({ x, y, r }: Disc, box: Span): boolean =>
  Math.hypot(
    x - Math.min(Math.max(x, box.left), box.right),
    y - Math.min(Math.max(y, box.top), box.bottom),
  ) < r;

const isInside = ({ x, y, r }: Disc, room: Span): boolean =>
  x - r >= room.left && x + r <= room.right && y - r >= room.top && y + r <= room.bottom;

export function costOf(
  place: Place,
  { target, blocks, room, size }: Ground,
  most = Number.POSITIVE_INFINITY,
): number {
  const body = bodyAt(place, size);
  const count = (span: Span): number => body.filter((disc) => !isInside(disc, span)).length;
  let sum = count(room) * OUTSIDE + count(target) * BESIDE;
  if (sum >= most) return sum;
  for (const { box, weight } of blocks) {
    sum += weight * body.filter((disc) => meets(disc, box)).length;
    if (sum >= most) return sum;
  }
  return sum;
}

const IN_BOX = ACROSS.flatMap((x) => DOWN.map((y) => ({ x, y })));
const ON_ROUND = ANGLES.map((angle) => {
  const { x, y } = heading(angle);
  return { x: (1 + x) / 2, y: (1 + y) / 2 };
});

function* placesOn({ target, round, size = GUIDE_SIZE }: Ground): Generator<Place> {
  const tip = (TIP_UNITS * size) / SHAPE_UNITS;
  for (const angle of ANGLES) {
    const turn = angle - LEAN;
    const way = heading(turn);
    for (const inset of INSETS) {
      const wide = target.right - target.left - 2 * inset;
      const high = target.bottom - target.top - 2 * inset;
      for (const at of round === true ? ON_ROUND : IN_BOX)
        yield {
          x: target.left + inset + wide * at.x - way.x * tip,
          y: target.top + inset + high * at.y - way.y * tip,
          turn,
        };
    }
  }
}

export const isFree = (place: Place, ground: Ground): boolean =>
  costOf(place, ground) < WEIGHT.text;

export function placeGuide(now: Place, ground: Ground): Place {
  const kept = costOf(now, ground);
  if (kept < WEIGHT.text) return now;
  let best = { place: now, cost: kept - KEPT };
  for (const place of placesOn(ground)) {
    const far = Math.hypot(place.x - now.x, place.y - now.y) * FAR;
    const cost = costOf(place, ground, best.cost) + far;
    if (cost < best.cost) best = { place, cost };
  }
  return best.place;
}
