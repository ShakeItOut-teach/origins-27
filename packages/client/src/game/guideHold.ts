import type { PlayerState } from "@o27/core";
import type { TutorialId } from "@o27/data";
import { LATE_MS, NEW_LOCK, OWN, closingNow, isHeldUp, nextLock, pickAim } from "./guideLock";
import type { Aimed, Lock } from "./guideLock";
import type { GuideAim, GuideLook, GuideStep } from "./guideAim";
import { openingShown } from "./openingDesk";
import { moveFrame } from "./tutorialFrame";
import { revealTarget, roomOnScreen } from "./tutorialReveal";

const LIT = "data-guide-lit";
const READ_MS = 2_000;
const SETTLE_MS = 600;
const ASK_AGAIN_MS = 2_000;
export const CLOSERS: readonly GuideAim[] = [
  { at: '[data-testid="glyph-close"]:not(:disabled)', say: "guide.close" },
  { at: '[data-testid="dialog-backdrop"]', say: "guide.close" },
];
const COMING = '[data-sheet-wait], [data-testid="on-demand-wait"]';

const ATTACK = '.of-nursery [data-testid="troop-role-frappe"][aria-pressed="true"]';

const isShown = (element: Element): boolean => element.getClientRects().length > 0;

export const frontVeil = (): Element | null =>
  [...document.querySelectorAll(".veil")]
    .filter((veil) => isShown(veil) && veil.closest("[data-guide]") === null)
    .at(-1) ?? null;

export const isBehindFront = (): boolean => document.querySelector("[data-front]") !== null;

function findShown(selector: string, veil: Element | null): Element | null {
  const modal = veil?.querySelector('[aria-modal="true"]') ?? null;
  for (const element of document.querySelectorAll(selector)) {
    if (isShown(element) && (modal === null || veil?.contains(element) === true)) return element;
  }
  return null;
}

const isOff = (element: Element): boolean => element.matches(":disabled, [aria-disabled='true']");

const own = (): Element | null => document.querySelector(OWN);

export const comeIntoView = (element: Element): boolean =>
  element.closest("[data-guide]") === null && revealTarget(element, new WeakSet(), roomOnScreen);

export interface Hold {
  element: Element | null;
  lit: Element | null;
  readAt: number | null;
  backAt: number | null;
  settleAt: number | null;
  aim: GuideAim | null;
  closing: boolean;
  step: GuideStep | null;
  stepAt: number;
  missingAt: number | null;
  asked: { chapter: TutorialId; at: number } | null;
  lock: Lock;
}

export const newHold = (): Hold => ({
  element: null,
  lit: null,
  readAt: null,
  backAt: null,
  settleAt: null,
  aim: null,
  closing: false,
  step: null,
  stepAt: 0,
  missingAt: null,
  asked: null,
  lock: NEW_LOCK,
});

export function light(held: Hold, lit: Element | null): void {
  if (lit === held.lit) return;
  held.lit?.removeAttribute(LIT);
  lit?.setAttribute(LIT, "");
  if (lit !== null) comeIntoView(lit);
  held.lit = lit;
}

export function isReading(held: Hold, found: Aimed | null, now: number): boolean {
  if (held.aim?.waits === undefined || held.readAt === null || found?.aim.waits !== undefined) {
    held.backAt = null;
    return false;
  }
  held.backAt ??= now;
  return now - Math.max(held.backAt, held.readAt) < READ_MS;
}

export function pointAt(held: Hold, element: Element | null, now: number): void {
  const isNew = element !== held.element;
  const settled = held.settleAt !== null && now >= held.settleAt;
  if (element !== null && (isNew || settled)) {
    comeIntoView(element);
    held.settleAt = isNew ? now + SETTLE_MS : null;
  }
  moveFrame(
    held.element,
    element === null ? null : { element, position: getComputedStyle(element).position },
  );
  held.element = element;
}

export function isDueAgain(held: Hold, due: TutorialId, now: number): boolean {
  if (held.asked?.chapter === due && now - held.asked.at <= ASK_AGAIN_MS) return false;
  held.asked = { chapter: due, at: now };
  return true;
}

function closeOver(held: Hold, veil: Element | null, waited: number): Aimed | null {
  const closing = closingNow(held.lock, waited);
  if (veil === null || closing === "wait" || document.querySelector(COMING) !== null) return null;
  const closer = pickAim(CLOSERS, { find: (at) => findShown(at, veil), covered: true, own });
  if (closing === "show" || !(closer?.element instanceof HTMLElement)) return closer;
  held.closing = true;
  closer.element.click();
  held.closing = false;
  return null;
}

export function findAim(held: Hold, step: GuideStep, view: GuideLook, now: number): Aimed | null {
  const veil = frontVeil();
  const screen = {
    find: (selector: string) => findShown(selector, veil),
    covered: veil !== null,
    own,
  };
  const found = pickAim(step.aims({ ...view, late: now - held.stepAt > LATE_MS }), screen);
  if (found !== null) {
    held.missingAt = null;
    return found;
  }
  held.missingAt ??= now;
  return closeOver(held, veil, now - held.missingAt);
}

const isReachable = (found: Aimed | null): boolean =>
  found !== null && !isHeldUp(found.aim) && (found.element === null || !isOff(found.element));

export function lockOn(held: Hold, step: GuideStep, found: Aimed | null, now: number): void {
  held.aim = found?.aim ?? null;
  const key = `${step.id} ${held.aim?.at ?? ""} ${held.aim?.say ?? ""}`;
  const isKept = held.aim === null && held.lock.key.startsWith(`${step.id} `);
  held.lock = nextLock(held.lock, {
    key: isKept ? held.lock.key : key,
    now,
    reachable: isReachable(found),
  });
}

export const lookOf = (state: PlayerState, seen: ReadonlySet<string>): GuideLook => ({
  state,
  seen,
  scene: frontVeil()?.matches(".capsule-veil") === true,
  late: false,
  isAttack: document.querySelector(ATTACK) !== null,
  opening: openingShown(),
});
