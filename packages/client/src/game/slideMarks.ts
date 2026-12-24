import type { OrganelleId } from "@o27/data";
import type { Point } from "./slideLayout";

export const MARK_PX = {
  digit: 7.8,
  edge: 1,
  pad: 8,
  timer: 23,
  badge: 18,
  core: 24,
} as const;

export interface Carrier {
  readonly id: OrganelleId;
  readonly at: Point;
  readonly r: number;
  readonly badge: boolean;
}

export interface Box extends Point {
  readonly w: number;
  readonly h: number;
}

const TIMER_CHARS = 6;
const CLEAR = 2;
const BESIDE = 6;
const ABOVE = 2;
const BLOCKED = 100;
const ON_BODY = 10;
const TURNS = 8;
const SIDEWAYS = 0.3;
const OTHER_SIDE = 6;

export const timerChars = (left: string): number => Math.max(left.length, TIMER_CHARS);

export const timerSize = (chars: number): { readonly w: number; readonly h: number } => ({
  w: 2 * (MARK_PX.edge + MARK_PX.pad) + chars * MARK_PX.digit,
  h: MARK_PX.timer,
});

export const badgeBox = ({ at, r }: Carrier): Box => ({
  x: at.x + r - MARK_PX.badge / 2,
  y: at.y - r + MARK_PX.badge / 2,
  w: MARK_PX.badge,
  h: MARK_PX.badge,
});

export function fromDisc(box: Box, disc: { readonly r: number } & Point): number {
  const round = Math.min(box.w, box.h) / 2;
  const dx = Math.max(0, Math.abs(disc.x - box.x) - (box.w / 2 - round));
  const dy = Math.max(0, Math.abs(disc.y - box.y) - (box.h / 2 - round));
  return Math.hypot(dx, dy) - round - disc.r;
}

export const fromBox = (a: Box, b: Box): number =>
  Math.max(Math.abs(a.x - b.x) - (a.w + b.w) / 2, Math.abs(a.y - b.y) - (a.h + b.h) / 2);

interface Rim extends Point {
  readonly r: number;
  readonly hard: number;
}

const pressed = (away: number): number => Math.max(0, CLEAR - away);

function* around(
  size: { readonly w: number; readonly h: number },
  carrier: Carrier,
): Generator<readonly [Box, number]> {
  const round = size.h / 2;
  const flat = size.w / 2 - round;
  for (const gap of [CLEAR, 4 * CLEAR, 9 * CLEAR, -round]) {
    const reach = carrier.r + gap + round;
    for (let turn = -TURNS; turn <= TURNS; turn++) {
      const dx = (turn / TURNS) * (flat + reach);
      const over = Math.max(0, Math.abs(dx) - flat);
      const dy = Math.sqrt(Math.max(0, reach ** 2 - over ** 2));
      const cost = Math.abs(dx) * SIDEWAYS + Math.max(gap, 0);
      yield [{ ...size, x: carrier.at.x + dx, y: carrier.at.y + dy }, cost] as const;
      yield [{ ...size, x: carrier.at.x + dx, y: carrier.at.y - dy }, cost + OTHER_SIDE] as const;
    }
  }
}

function within(value: number, half: number, full: number, out: number): number {
  const low = half - out;
  return Math.max(low, Math.min(full - low, value));
}

function rims(carriers: readonly Carrier[], but: Carrier): Rim[] {
  return carriers.flatMap((one) => {
    const core = { ...one.at, r: MARK_PX.core, hard: BLOCKED };
    if (one === but) return one.id === "nucleus" ? [core] : [];
    const rim = { ...one.at, r: one.r };
    return one.id === "nucleus" ? [core, { ...rim, hard: ON_BODY }] : [{ ...rim, hard: BLOCKED }];
  });
}

export function seatTimer(
  carriers: readonly Carrier[],
  building: OrganelleId,
  chars: number,
  plate: { readonly width: number; readonly height: number },
): Point | null {
  const carrier = carriers.find((one) => one.id === building);
  if (carrier === undefined) return null;
  const size = timerSize(chars);
  const discs = rims(carriers, carrier);
  const badges = carriers.filter((one) => one.badge).map(badgeBox);
  let best: Point = carrier.at;
  let least = Infinity;
  for (const [box, cost] of around(size, carrier)) {
    const at = {
      ...size,
      x: within(box.x, size.w / 2, plate.width, BESIDE),
      y: within(box.y, size.h / 2, plate.height, ABOVE),
    };
    let total = cost + pressed(fromDisc(at, { ...carrier.at, r: carrier.r }));
    for (const disc of discs) total += disc.hard * pressed(fromDisc(at, disc));
    for (const badge of badges) total += BLOCKED * pressed(fromBox(at, badge));
    if (total < least) {
      least = total;
      best = at;
    }
  }
  return { x: best.x - carrier.at.x, y: best.y - carrier.at.y };
}
