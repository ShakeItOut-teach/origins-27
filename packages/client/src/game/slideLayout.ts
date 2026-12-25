import { RING_ORDER } from "../cell/slots";
import { keyForGame } from "./shortcuts";
import type { KeyFacts } from "./shortcuts";
import type { Layout, Movable, Place } from "./slidePlace";

export const SLIDE_SIZE = 6;
export const UNIT_MOST = 96;

const HALF = 0.5;
const SLACK = 0.002;
const CLEAR = 0.0005;
const STEP = 0.25;

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Disc extends Point {
  readonly r: number;
}

export interface Field {
  readonly cols: number;
  readonly rows: number;
  readonly unit: number;
}

export type Shown = Readonly<Record<Movable, Place>>;

export function fieldOf(width: number, height: number): Field {
  const unit = Math.min(Math.min(width, height) / SLIDE_SIZE, UNIT_MOST);
  return { cols: width / unit, rows: height / unit, unit };
}

export function toPoint(place: Place, field: Field): Point {
  return { x: HALF + place.x * (field.cols - 1), y: HALF + place.y * (field.rows - 1) };
}

const share = (value: number): number => Math.min(1, Math.max(0, Math.round(value * 1e4) / 1e4));

export function toPlace(at: Point, field: Field): Place {
  return { x: share((at.x - HALF) / (field.cols - 1)), y: share((at.y - HALF) / (field.rows - 1)) };
}

export function zoneDiscs(zone: readonly Disc[], field: Field): Disc[] {
  return zone.map(({ x, y, r }) => ({ x: field.cols / 2 + x, y: field.rows / 2 + y, r: r + HALF }));
}

const FROM_THE_LEFT_UP: readonly (readonly [number, number])[] = [
  [0, 4],
  [0, 3],
  [0, 2],
  [0, 1],
  [1, 0],
  [3, 0],
  [4, 0],
  [5, 1],
  [5, 2],
  [5, 4],
  [4, 5],
  [3, 5],
  [2, 5],
  [1, 5],
];

export const DEFAULT_LAYOUT = Object.fromEntries(
  RING_ORDER.map((id, rank) => {
    const [col, row] = FROM_THE_LEFT_UP[rank] ?? [0, 0];
    return [id, { x: col / (SLIDE_SIZE - 1), y: row / (SLIDE_SIZE - 1) }];
  }),
) as Shown;

export const gap = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

const clamp = (value: number, high: number): number => Math.min(high - HALF, Math.max(HALF, value));

const inside = (at: Point, field: Field): Point => ({
  x: clamp(at.x, field.cols),
  y: clamp(at.y, field.rows),
});

export function isFree(at: Point, field: Field, discs: readonly Disc[]): boolean {
  return gap(at, inside(at, field)) <= SLACK && discs.every((one) => gap(at, one) >= one.r - SLACK);
}

function crossings(a: Disc, b: Disc): Point[] {
  const far = gap(a, b);
  if (far === 0) return [];
  const along = (a.r ** 2 - b.r ** 2 + far ** 2) / (2 * far);
  const off = Math.sqrt(a.r ** 2 - along ** 2);
  if (Number.isNaN(off)) return [];
  const ux = (b.x - a.x) / far;
  const uy = (b.y - a.y) / far;
  return [off, -off].map((side) => ({
    x: a.x + along * ux + side * uy,
    y: a.y + along * uy - side * ux,
  }));
}

function edgeCrossings(disc: Disc, field: Field): Point[] {
  const across = (from: number): number[] => {
    const reach = Math.sqrt(disc.r ** 2 - from ** 2);
    return Number.isNaN(reach) ? [] : [reach, -reach];
  };
  return [
    ...[HALF, field.cols - HALF].flatMap((x) =>
      across(x - disc.x).map((reach) => ({ x, y: disc.y + reach })),
    ),
    ...[HALF, field.rows - HALF].flatMap((y) =>
      across(y - disc.y).map((reach) => ({ x: disc.x + reach, y })),
    ),
  ];
}

function onRim(at: Point, disc: Disc): Point {
  const far = gap(at, disc);
  if (far === 0) return { x: disc.x + disc.r, y: disc.y };
  return {
    x: disc.x + ((at.x - disc.x) * disc.r) / far,
    y: disc.y + ((at.y - disc.y) * disc.r) / far,
  };
}

export function nearestFree(wanted: Point, field: Field, discs: readonly Disc[]): Point | null {
  const start = inside(wanted, field);
  if (isFree(start, field, discs)) return start;
  const rims = discs.map((disc) => ({ ...disc, r: disc.r + CLEAR }));
  const corners = [HALF, field.cols - HALF].flatMap((x) =>
    [HALF, field.rows - HALF].map((y) => ({ x, y })),
  );
  const candidates = [
    ...corners,
    ...rims.flatMap((disc, rank) => [
      onRim(start, disc),
      ...edgeCrossings(disc, field),
      ...rims.slice(rank + 1).flatMap((other) => crossings(disc, other)),
    ]),
  ];
  let best: Point | null = null;
  for (const one of candidates) {
    if (best !== null && gap(one, start) >= gap(best, start)) continue;
    if (isFree(one, field, discs)) best = inside(one, field);
  }
  return best;
}

export function discsBeside(
  shown: Readonly<Partial<Record<Movable, Place>>>,
  id: Movable,
  field: Field,
  zone: readonly Disc[],
): Disc[] {
  const others = Object.entries(shown).flatMap(([one, place]) =>
    one === id ? [] : [{ ...toPoint(place, field), r: 1 }],
  );
  return [...zoneDiscs(zone, field), ...others].map((one) => ({ ...one, r: one.r + SLACK / 2 }));
}

function settleInOrder(
  order: readonly Movable[],
  saved: Layout,
  field: Field,
  zone: readonly Disc[],
): Shown | Movable {
  const discs = zoneDiscs(zone, field);
  const shown: Partial<Record<Movable, Place>> = {};
  for (const id of order) {
    const wanted = saved[id] ?? DEFAULT_LAYOUT[id];
    const from = toPoint(wanted, field);
    const at = nearestFree(from, field, discs);
    if (at === null) return id;
    shown[id] = gap(at, from) === 0 ? wanted : toPlace(at, field);
    discs.push({ ...at, r: 1 });
  }
  return shown as Shown;
}

export function settleLayout(
  ids: readonly Movable[],
  saved: Layout,
  field: Field,
  zone: readonly Disc[],
): Shown {
  const newestFirst = (Object.keys(saved) as Movable[]).reverse().filter((id) => ids.includes(id));
  let order = [...newestFirst, ...ids.filter((id) => saved[id] === undefined)];
  for (let tries = 0; tries < ids.length; tries++) {
    const settled = settleInOrder(order, saved, field, zone);
    if (typeof settled !== "string") return settled;
    order = [settled, ...order.filter((id) => id !== settled)];
  }
  return Object.fromEntries(ids.map((id) => [id, DEFAULT_LAYOUT[id]])) as Shown;
}

export function moveTo(saved: Layout, shown: Shown, id: Movable, place: Place): Layout {
  const seen: Layout = shown;
  const fresh = Object.entries(seen).filter(([one]) => saved[one as Movable] === undefined);
  const kept = Object.entries(saved).map(([one, at]) => [one, seen[one as Movable] ?? at] as const);
  const others = [...fresh, ...kept].filter(([one]) => one !== id);
  return Object.fromEntries([...others, [id, place]]);
}

const ARROWS: Readonly<Record<string, Point>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

export const ARROW_KEYS = Object.keys(ARROWS).join(" ");

export type ArrowPress = Pick<KeyFacts, "key" | "ctrlKey" | "metaKey" | "altKey">;

export function isArrow({ key, ctrlKey, metaKey, altKey }: ArrowPress): boolean {
  const press = { ctrlKey, metaKey, altKey, tag: "BUTTON", editable: false };
  return Object.hasOwn(ARROWS, key) && keyForGame(press);
}

export function stepFrom(
  key: string,
  from: Point,
  field: Field,
  discs: readonly Disc[],
): Point | null {
  const way = ARROWS[key];
  if (way === undefined) return null;
  const most = Math.ceil(Math.max(field.cols, field.rows) / STEP);
  for (let step = 1; step <= most; step++) {
    const far = { x: from.x + way.x * STEP * step, y: from.y + way.y * STEP * step };
    const at = inside(far, field);
    if (gap(at, from) > SLACK && isFree(at, field, discs)) return at;
    if (gap(at, far) > 0) return null;
  }
  return null;
}

export type SlideTouch =
  | { readonly kind: "open"; readonly id: Movable }
  | { readonly kind: "choose"; readonly id: Movable | null };

export function slideTouch(choosing: boolean, picked: Movable | null, id: Movable): SlideTouch {
  if (!choosing) return { kind: "open", id };
  return { kind: "choose", id: picked === id ? null : id };
}
