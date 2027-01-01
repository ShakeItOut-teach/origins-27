import type { GuideAim } from "./guideSteps";

export const STUCK_MS = 10_000;
export const STUCK_TAPS = 3;
export const STUCK_STRAYS = 8;
export const CLOSE_MS = 700;
export const LATE_MS = 4_000;

export interface Lock {
  readonly key: string;
  readonly since: number;
  readonly lostAt: number | null;
  readonly taps: number;
  readonly strays: number;
  readonly open: boolean;
}

export const NEW_LOCK: Lock = {
  key: "",
  since: 0,
  lostAt: null,
  taps: 0,
  strays: 0,
  open: false,
};

export interface LockLook {
  readonly key: string;
  readonly now: number;
  readonly reachable: boolean;
}

function isStuck(lock: Lock, now: number): boolean {
  if (lock.lostAt !== null && now - lock.lostAt >= STUCK_MS) return true;
  return now - lock.since >= STUCK_MS && (lock.taps >= STUCK_TAPS || lock.strays >= STUCK_STRAYS);
}

export function nextLock(lock: Lock, { key, now, reachable }: LockLook): Lock {
  const same = lock.key === key;
  const from = same ? lock : { ...NEW_LOCK, key, since: now };
  const lostAt = reachable ? null : (from.lostAt ?? now);
  const open = from.open || isStuck({ ...from, lostAt }, now);
  return same && lostAt === lock.lostAt && open === lock.open ? lock : { ...from, lostAt, open };
}

export const touched = (lock: Lock, hit: boolean): Lock =>
  hit ? { ...lock, taps: lock.taps + 1 } : { ...lock, strays: lock.strays + 1 };

const ALWAYS = "[data-guide], .account-open";
const CONTROL = 'button, a, input, select, textarea, [role="button"], [role="tab"], [tabindex]';

export type Touch = "aim" | "free" | "stray";

export interface Touched {
  readonly closest: (selector: string) => unknown;
}

export function readTouch<T extends Touched>(
  on: T,
  aim: { readonly contains: (other: T) => boolean } | null,
  isOpen: boolean,
): Touch {
  if (aim?.contains(on) === true) return "aim";
  return isOpen || on.closest(ALWAYS) !== null ? "free" : "stray";
}

export const isControl = (on: Touched): boolean => on.closest(CONTROL) !== null;

export interface GuideScreen {
  readonly find: (selector: string) => Element | null;
  readonly covered: boolean;
}

export interface Aimed {
  readonly aim: GuideAim;
  readonly element: Element | null;
}

export function pickAim(aims: readonly GuideAim[], screen: GuideScreen): Aimed | null {
  for (const aim of aims) {
    if (aim.at === null) {
      if (!screen.covered || aim.waits === true) return { aim, element: null };
      continue;
    }
    const element = screen.find(aim.at);
    if (element !== null) return { aim, element };
  }
  return null;
}

export const isHeldUp = (aim: GuideAim): boolean => {
  const left = aim.fill?.t;
  return aim.waits === true && typeof left === "object" && "ms" in left && left.ms < -STUCK_MS;
};
