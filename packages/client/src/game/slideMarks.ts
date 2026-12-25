import type { OrganelleId } from "@o27/data";
import type { Box } from "./mapBoxes";
import type { Point } from "./slideLayout";

export const MARK_PX = {
  digit: 7.2,
  letter: 7.2,
  icon: 20,
  edge: 1,
  pad: 4,
  timer: 14,
  queue: 22,
  name: 22,
  badge: 18,
  level: { right: 4, bottom: 8, digit: 7.8, high: 13 },
  core: 24,
} as const;

export interface Carrier {
  readonly id: OrganelleId;
  readonly at: Point;
  readonly r: number;
  readonly left: string | null;
  readonly queued: number;
  readonly level: number;
  readonly badge: string | null;
  readonly name: string | null;
}

export interface Seat extends Point {
  readonly tall: boolean;
}

export interface Seats {
  readonly pill: Seat | null;
  readonly name: Seat | null;
}

const TIMER_CHARS = 6;
const CLEAR = 2;
const OUTSIDE = 6;
const BLOCKED = 100;
const ON_BODY = 10;
const ROUNDS = 3;
const TURNS = 8;
const SIDEWAYS = 0.3;
const OTHER_SIDE = 6;
const TALLER = 4;

const across = (chars: number, one: number): number =>
  2 * (MARK_PX.edge + MARK_PX.pad) + Math.max(chars, 0) * one;

export const steadyTimer = (left: string): string => "0".repeat(Math.max(left.length, TIMER_CHARS));

export function pillSizes(
  left: string | null,
  queued: number,
): { width: number; height: number }[] {
  const file = MARK_PX.icon + String(queued).length * MARK_PX.digit;
  if (left === null)
    return [{ width: 2 * MARK_PX.edge + file + MARK_PX.pad, height: MARK_PX.queue }];
  const timer = across(Math.max(left.length, TIMER_CHARS), MARK_PX.digit);
  if (queued === 0) return [{ width: timer, height: MARK_PX.timer }];
  return [
    { width: timer + MARK_PX.pad + MARK_PX.digit + file, height: MARK_PX.queue },
    { width: timer, height: 2 * MARK_PX.edge + MARK_PX.pad + 12 + MARK_PX.icon },
  ];
}

export const nameSize = (name: string): { width: number; height: number } => ({
  width: across(name.length, MARK_PX.letter) + 2 * MARK_PX.pad,
  height: MARK_PX.name,
});

export function levelBox({ at, r, level }: Carrier): Box {
  const { right, bottom, digit, high } = MARK_PX.level;
  const width = String(level).length * digit;
  return { x: at.x + r - right - width / 2, y: at.y + r - bottom - high / 2, width, height: high };
}

export function badgeBox({ at, r, badge }: Carrier): Box {
  const width = Math.max(MARK_PX.badge, 2 * MARK_PX.pad + (badge ?? "").length * MARK_PX.digit);
  return {
    x: at.x + r - width / 2,
    y: at.y - r + MARK_PX.badge / 2,
    width,
    height: MARK_PX.badge,
  };
}

export function fromDisc(box: Box, disc: { readonly r: number } & Point): number {
  const round = Math.min(box.width, box.height) / 2;
  const dx = Math.max(0, Math.abs(disc.x - box.x) - (box.width / 2 - round));
  const dy = Math.max(0, Math.abs(disc.y - box.y) - (box.height / 2 - round));
  return Math.hypot(dx, dy) - round - disc.r;
}

export const fromBox = (a: Box, b: Box): number =>
  Math.max(
    Math.abs(a.x - b.x) - (a.width + b.width) / 2,
    Math.abs(a.y - b.y) - (a.height + b.height) / 2,
  );

interface Rim extends Point {
  readonly r: number;
  readonly hard: number;
}

interface Water {
  readonly width: number;
  readonly height: number;
  readonly discs: readonly Rim[];
  readonly boxes: readonly Box[];
}

const pressed = (away: number): number => Math.max(0, CLEAR - away);

function* around(
  size: { readonly width: number; readonly height: number },
  carrier: Carrier,
): Generator<readonly [Box, number, boolean]> {
  const round = Math.min(size.width, size.height) / 2;
  const flat = size.width / 2 - round;
  for (const gap of [CLEAR, 4 * CLEAR, 9 * CLEAR, -round]) {
    const reach = carrier.r + gap + round;
    for (let turn = -TURNS; turn <= TURNS; turn++) {
      const dx = (turn / TURNS) * (flat + reach);
      const over = Math.max(0, Math.abs(dx) - flat);
      const dy = size.height / 2 - round + Math.sqrt(Math.max(0, reach ** 2 - over ** 2));
      const cost = Math.abs(dx) * SIDEWAYS + Math.max(gap, 0);
      for (const down of [true, false])
        yield [
          { ...size, x: carrier.at.x + dx, y: carrier.at.y + (down ? dy : -dy) },
          cost,
          down,
        ] as const;
    }
  }
}

function within(value: number, half: number, full: number): number {
  const low = half - OUTSIDE;
  return Math.max(low, Math.min(full - low, value));
}

function seat(
  sizes: readonly { readonly width: number; readonly height: number }[],
  carrier: Carrier,
  below: boolean,
  water: Water,
): Box {
  let best: Box = { ...carrier.at, width: 0, height: 0 };
  let least = Infinity;
  sizes.forEach((size, rank) => {
    for (const [box, cost, down] of around(size, carrier)) {
      const at = {
        ...size,
        x: within(box.x, size.width / 2, water.width),
        y: within(box.y, size.height / 2, water.height),
      };
      let total = cost + rank * TALLER + (down === below ? 0 : OTHER_SIDE);
      total += pressed(fromDisc(at, { ...carrier.at, r: carrier.r }));
      if (total >= least) continue;
      for (const disc of water.discs) total += disc.hard * pressed(fromDisc(at, disc));
      for (const other of water.boxes) total += BLOCKED * pressed(fromBox(at, other));
      if (total < least) {
        least = total;
        best = at;
      }
    }
  });
  return best;
}

interface Mark {
  readonly of: Carrier;
  readonly sizes: readonly { readonly width: number; readonly height: number }[];
  readonly below: boolean;
  box: Box | null;
}

function rims(carriers: readonly Carrier[], but: Carrier): Rim[] {
  return carriers.flatMap((one) => {
    const core = { ...one.at, r: MARK_PX.core, hard: BLOCKED };
    if (one === but) return one.id === "nucleus" ? [core] : [];
    const rim = { ...one.at, r: one.r };
    return one.id === "nucleus" ? [core, { ...rim, hard: ON_BODY }] : [{ ...rim, hard: BLOCKED }];
  });
}

export function seatMarks(
  carriers: readonly Carrier[],
  width: number,
  height: number,
): ReadonlyMap<OrganelleId, Seats> {
  const building = carriers.filter((one) => one.left !== null);
  const queued = carriers.filter((one) => one.left === null && one.queued > 0);
  const named = carriers.filter((one) => one.name !== null);
  const pills: Mark[] = [...building, ...queued].map((of) => ({
    of,
    sizes: pillSizes(of.left, of.queued),
    below: of.left !== null,
    box: null,
  }));
  const names: Mark[] = named.map((of) => ({
    of,
    sizes: [nameSize(of.name ?? "")],
    below: true,
    box: null,
  }));
  const marks = [...pills, ...names];
  const badges = carriers.filter((one) => one.badge !== null).map(badgeBox);
  for (let round = 0; round < ROUNDS; round++)
    for (const mark of marks) {
      const { of } = mark;
      const level = of.id !== "nucleus" && of.level > 0 && of.left === null;
      const others = marks.flatMap((one) => (one === mark || one.box === null ? [] : [one.box]));
      mark.box = seat(mark.sizes, of, mark.below, {
        width,
        height,
        discs: rims(carriers, of),
        boxes: [...badges, ...others, ...(level ? [levelBox(of)] : [])],
      });
    }
  const seatOf = (list: readonly Mark[], of: Carrier): Seat | null => {
    const mark = list.find((one) => one.of === of);
    if (mark === undefined || mark.box === null) return null;
    const { x, y, width } = mark.box;
    return { x: x - of.at.x, y: y - of.at.y, tall: width !== mark.sizes[0]?.width };
  };
  return new Map(
    carriers.map((of) => [of.id, { pill: seatOf(pills, of), name: seatOf(names, of) }]),
  );
}
