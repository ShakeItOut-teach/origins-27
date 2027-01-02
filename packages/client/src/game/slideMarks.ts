import type { OrganelleId } from "@o27/data";
import { LETTER_PX } from "./mapBoxes";
import type { Box } from "./mapBoxes";
import type { Point } from "./slideLayout";

export const MARK_PX = {
  digit: 7.8,
  edge: 1,
  pad: 8,
  timer: 23,
  badge: 18,
  badgePad: 4,
  level: { right: 4, bottom: 8, digit: 7.8, high: 13 },
  core: 24,
  finish: { high: 44, around: 50, letter: 7 },
} as const;

export interface Carrier {
  readonly id: OrganelleId;
  readonly at: Point;
  readonly r: number;
  readonly level: number;
  readonly badge: string | null;
}

const TIMER_CHARS = 6;
const CLEAR = 2;
const BESIDE = 6;
const ABOVE = 2;
const BLOCKED = 100;
const ON_BODY = 10;
const ON_OWN = 10;
const TURNS = 12;
const GAPS = [CLEAR, 8, 18, 28, -4, -8, -12, -16];
const SIDEWAYS = 0.3;
const OTHER_SIDE = 6;

export const timerChars = (left: string): number => Math.max(left.length, TIMER_CHARS);

export const timerSize = (chars: number): { readonly width: number; readonly height: number } => ({
  width: 2 * (MARK_PX.edge + MARK_PX.pad) + chars * MARK_PX.digit,
  height: MARK_PX.timer,
});

export const finishSize = (
  chars: number,
  word: string,
): { readonly width: number; readonly height: number } => ({
  width: MARK_PX.finish.around + word.length * MARK_PX.finish.letter + chars * MARK_PX.digit,
  height: MARK_PX.finish.high,
});

export function levelBox({ at, r, level }: Carrier): Box {
  const { right, bottom, digit, high } = MARK_PX.level;
  const width = String(level).length * digit;
  return { x: at.x + r - right - width / 2, y: at.y + r - bottom - high / 2, width, height: high };
}

export function badgeBox({ at, r, badge }: Carrier): Box {
  const width = Math.max(MARK_PX.badge, 2 * MARK_PX.badgePad + (badge ?? "").length * LETTER_PX);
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

const pressed = (away: number): number => Math.max(0, CLEAR - away);

function* around(
  size: { readonly width: number; readonly height: number },
  carrier: Carrier,
): Generator<readonly [Box, number]> {
  const round = size.height / 2;
  const flat = size.width / 2 - round;
  for (const gap of [...GAPS, -round]) {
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
  size: { readonly width: number; readonly height: number },
  plate: { readonly width: number; readonly height: number },
): Point | null {
  const carrier = carriers.find((one) => one.id === building);
  if (carrier === undefined) return null;
  const discs = rims(carriers, carrier);
  const boxes = [
    ...carriers.filter((one) => one.badge !== null).map(badgeBox),
    ...carriers.filter((one) => one !== carrier && one.level > 0).map(levelBox),
  ];
  let best: Point = carrier.at;
  let least = Infinity;
  for (const [spot, cost] of around(size, carrier)) {
    const at = {
      ...size,
      x: within(spot.x, size.width / 2, plate.width, BESIDE),
      y: within(spot.y, size.height / 2, plate.height, ABOVE),
    };
    let total = cost + ON_OWN * pressed(fromDisc(at, { ...carrier.at, r: carrier.r }));
    for (const disc of discs) total += disc.hard * pressed(fromDisc(at, disc));
    for (const box of boxes) total += BLOCKED * pressed(fromBox(at, box));
    if (total < least) {
      least = total;
      best = at;
    }
  }
  return { x: best.x - carrier.at.x, y: best.y - carrier.at.y };
}
