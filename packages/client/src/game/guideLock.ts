import type { GuideAim } from "./guideAim";

export const STUCK_MS = 10_000;
export const STUCK_TAPS = 3;
export const STUCK_STRAYS = 8;
export const DEAD_MS = 30_000;
export const DEAD_TAPS = 6;
export const CLOSE_MS = 700;
export const LATE_MS = 4_000;

export interface Lock {
  readonly key: string;
  readonly since: number;
  readonly lostAt: number | null;
  readonly taps: number;
  readonly strays: number;
  readonly free: boolean;
  readonly open: boolean;
}

export const NEW_LOCK: Lock = {
  key: "",
  since: 0,
  lostAt: null,
  taps: 0,
  strays: 0,
  free: false,
  open: false,
};

export interface LockLook {
  readonly key: string;
  readonly now: number;
  readonly reachable: boolean;
}

function isStuck(lock: Lock, now: number): boolean {
  if (lock.lostAt !== null && now - lock.lostAt >= STUCK_MS) return true;
  const age = now - lock.since;
  if (age >= DEAD_MS && lock.taps >= DEAD_TAPS) return true;
  return age >= STUCK_MS && lock.strays >= STUCK_STRAYS;
}

const isDull = (lock: Lock, now: number): boolean =>
  now - lock.since >= STUCK_MS && lock.taps >= STUCK_TAPS;

export function nextLock(lock: Lock, { key, now, reachable }: LockLook): Lock {
  const same = lock.key === key;
  const from = same ? lock : { ...NEW_LOCK, key, since: now };
  const lostAt = reachable ? null : (from.lostAt ?? now);
  const open = from.open || isStuck({ ...from, lostAt }, now);
  const free = open || from.free || isDull(from, now);
  const isKept = same && lostAt === lock.lostAt && open === lock.open && free === lock.free;
  return isKept ? lock : { ...from, lostAt, open, free };
}

export const touched = (lock: Lock, hit: boolean): Lock =>
  hit ? { ...lock, taps: lock.taps + 1 } : { ...lock, strays: lock.strays + 1 };

export type Closing = "wait" | "click" | "show";

export function closingNow(lock: Lock, waited: number): Closing {
  if (lock.free || waited < CLOSE_MS) return "wait";
  return waited < 2 * CLOSE_MS ? "click" : "show";
}

const ALWAYS = "[data-guide], .account-open";
const CONTROL = 'button, a, input, select, textarea, [role="button"], [role="tab"], [tabindex]';

export type Touch = "aim" | "free" | "stray";

export interface Touched {
  readonly closest: (selector: string) => unknown;
}

export function readTouch<T extends Touched>(
  on: T,
  aims: readonly ({ readonly contains: (other: T) => boolean } | null)[],
  isFree: boolean,
): Touch {
  if (aims.some((aim) => aim?.contains(on) === true)) return "aim";
  return isFree || on.closest(ALWAYS) !== null ? "free" : "stray";
}

export const isControl = (on: Touched): boolean => on.closest(CONTROL) !== null;

export interface GuideScreen {
  readonly find: (selector: string) => Element | null;
  readonly covered: boolean;
  readonly own: () => Element | null;
}

export interface Aimed {
  readonly aim: GuideAim;
  readonly element: Element | null;
  readonly lit: Element | null;
}

export const OWN = "[data-guide] [data-guide-go]";

export function pickAim(aims: readonly GuideAim[], screen: GuideScreen): Aimed | null {
  for (const aim of aims) {
    const lit = aim.lit === undefined ? null : screen.find(aim.lit);
    if (aim.at === null) {
      const stands = aim.lit === undefined ? !screen.covered : lit !== null;
      if (aim.waits !== undefined) return { aim, element: null, lit: null };
      if (stands) return { aim, element: screen.own(), lit };
      continue;
    }
    const element = screen.find(aim.at);
    if (element !== null) return { aim, element, lit };
  }
  return null;
}

export const isHeldUp = (aim: GuideAim): boolean => {
  const left = aim.fill?.t;
  return aim.waits !== undefined && typeof left === "object" && "ms" in left && left.ms < -STUCK_MS;
};
