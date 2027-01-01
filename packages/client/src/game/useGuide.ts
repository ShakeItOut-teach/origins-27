import { useCallback, useEffect, useRef, useState } from "react";
import type { PlayerState } from "@o27/core";
import type { TutorialId } from "@o27/data";
import type { GuideDesk } from "./guideDesk";
import {
  CLOSE_MS,
  LATE_MS,
  NEW_LOCK,
  isControl,
  isHeldUp,
  nextLock,
  pickAim,
  readTouch,
  touched,
} from "./guideLock";
import type { Lock } from "./guideLock";
import { dueChapter, guideStep } from "./guideSteps";
import type { GuideAim, GuideStep } from "./guideSteps";
import { moveFrame } from "./tutorialFrame";
import { revealTarget, roomOnScreen } from "./tutorialReveal";

export const SHAKE = "data-tuto-shake";
const SHAKE_MS = 720;
const LOOK_MS = 200;
const SETTLE_MS = 600;
const ASK_AGAIN_MS = 2_000;
const CLOSER = '[data-testid="glyph-close"]:not(:disabled), [data-testid="dialog-backdrop"]';
const COMING = '[data-sheet-wait], [data-testid="on-demand-wait"]';

export interface GuideShown {
  readonly step: string;
  readonly chapter: TutorialId;
  readonly aim: GuideAim;
  readonly side: "top" | "bottom" | "middle";
  readonly open: boolean;
}

export interface GuideInput {
  readonly state: PlayerState;
  readonly desk: GuideDesk;
  readonly paused: boolean;
  readonly clock: () => number;
  readonly learned: (chapter: TutorialId) => void;
}

const isShown = (element: Element): boolean => element.getClientRects().length > 0;

const frontVeil = (): Element | null =>
  [...document.querySelectorAll(".veil")].filter(isShown).at(-1) ?? null;

function findShown(selector: string, veil: Element | null): Element | null {
  const modal = veil?.querySelector('[aria-modal="true"]') ?? null;
  for (const element of document.querySelectorAll(selector)) {
    if (isShown(element) && (modal === null || veil?.contains(element) === true)) return element;
  }
  return null;
}

function sideOf(element: Element | null): GuideShown["side"] {
  if (element === null) return "middle";
  const box = element.getBoundingClientRect();
  return box.top + box.height / 2 > window.innerHeight / 2 ? "top" : "bottom";
}

const isOff = (element: Element): boolean => element.matches(":disabled, [aria-disabled='true']");

const comeIntoView = (element: Element): boolean =>
  revealTarget(element, new WeakSet(), roomOnScreen);

const sameShown = (one: GuideShown | null, other: GuideShown | null): boolean =>
  one === other || JSON.stringify(one) === JSON.stringify(other);

interface Hold {
  element: Element | null;
  settleAt: number | null;
  aim: GuideAim | null;
  closing: boolean;
  step: GuideStep | null;
  stepAt: number;
  missingAt: number | null;
  asked: { chapter: TutorialId; at: number } | null;
  lock: Lock;
}

export function useGuide(input: GuideInput): GuideShown | null {
  const latest = useRef(input);
  latest.current = input;
  const [shown, setShown] = useState<GuideShown | null>(null);
  const hold = useRef<Hold>({
    element: null,
    settleAt: null,
    aim: null,
    closing: false,
    step: null,
    stepAt: 0,
    missingAt: null,
    asked: null,
    lock: NEW_LOCK,
  });

  const look = useCallback((): void => {
    const { state, desk, paused, clock, learned } = latest.current;
    const held = hold.current;
    const now = clock();
    const point = (element: Element | null): void => {
      if (element !== null && element !== held.element) {
        comeIntoView(element);
        held.settleAt = now + SETTLE_MS;
      } else if (element !== null && held.settleAt !== null && now >= held.settleAt) {
        comeIntoView(element);
        held.settleAt = null;
      }
      moveFrame(
        held.element,
        element === null ? null : { element, position: getComputedStyle(element).position },
      );
      held.element = element;
    };
    if (paused) {
      point(null);
      setShown(null);
      return;
    }
    const veil = frontVeil();
    const view = {
      state,
      seen: desk.get().seen,
      scene: veil?.matches(".capsule-veil") === true,
      late: false,
    };
    const due = dueChapter(view);
    if (due !== null && (held.asked?.chapter !== due || now - held.asked.at > ASK_AGAIN_MS)) {
      held.asked = { chapter: due, at: now };
      learned(due);
    }
    const step = guideStep(view);
    if (step === null) {
      point(null);
      setShown(null);
      if (due === null) desk.stop();
      return;
    }
    if (step !== held.step) {
      held.step = step;
      held.stepAt = now;
      held.missingAt = null;
      desk.show(step.tabs ?? [], step.reports === true);
    }
    const screen = {
      find: (selector: string) => findShown(selector, veil),
      covered: veil !== null,
    };
    let found = pickAim(step.aims({ ...view, late: now - held.stepAt > LATE_MS }), screen);
    if (found === null) {
      held.missingAt ??= now;
      const waited = now - held.missingAt;
      const closer = waited < CLOSE_MS ? null : findShown(CLOSER, veil);
      if (
        veil !== null &&
        closer instanceof HTMLElement &&
        document.querySelector(COMING) === null
      ) {
        if (waited < 2 * CLOSE_MS) {
          held.closing = true;
          closer.click();
          held.closing = false;
        } else found = { aim: { at: CLOSER, say: "guide.close" }, element: closer };
      }
    } else {
      held.missingAt = null;
    }
    point(found?.element ?? null);
    const aim = found?.aim ?? null;
    held.aim = aim;
    held.lock = nextLock(held.lock, {
      key: `${step.id} ${aim?.say ?? held.lock.key.split(" ")[1] ?? ""}`,
      now,
      reachable:
        found !== null && !isHeldUp(found.aim) && (found.element === null || !isOff(found.element)),
    });
    const { open } = held.lock;
    const side = sideOf(found?.element ?? null);
    setShown((before) => {
      const next =
        aim === null
          ? before === null
            ? null
            : { ...before, open }
          : { step: step.id, chapter: step.chapter, aim, side, open };
      return sameShown(before, next) ? before : next;
    });
  }, []);

  useEffect(() => {
    look();
  });
  useEffect(() => {
    const timer = window.setInterval(look, LOOK_MS);
    const held = hold.current;
    return () => {
      window.clearInterval(timer);
      moveFrame(held.element, null);
      held.element = null;
    };
  }, [look]);

  useEffect(() => {
    let shaking = 0;
    const shake = (): void => {
      const { element } = hold.current;
      if (element !== null) comeIntoView(element);
      const moved = [element, document.querySelector("[data-guide]")];
      for (const one of moved) one?.setAttribute(SHAKE, "");
      window.clearTimeout(shaking);
      shaking = window.setTimeout(() => {
        for (const one of document.querySelectorAll(`[${SHAKE}]`)) one.removeAttribute(SHAKE);
      }, SHAKE_MS);
    };
    const touchOf = (event: Event): "aim" | "free" | "stray" => {
      const { element, lock, closing } = hold.current;
      if (closing || latest.current.paused || !(event.target instanceof Element)) return "free";
      return readTouch(event.target, element, lock.open);
    };
    const refuse = (event: Event): void => {
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    const onPress = (event: Event): void => {
      if (touchOf(event) !== "stray") return;
      if (event.target instanceof Element && isControl(event.target)) refuse(event);
    };
    const onClick = (event: MouseEvent): void => {
      const touch = touchOf(event);
      if (touch === "free") return;
      const held = hold.current;
      held.lock = touched(held.lock, touch === "aim");
      if (touch === "stray") {
        refuse(event);
        shake();
        return;
      }
      if (held.aim?.marks === true && held.step !== null) latest.current.desk.see(held.step.id);
    };
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== "Enter" && event.key !== " ") return;
      if (touchOf(event) !== "stray") return;
      refuse(event);
      shake();
      const { element } = hold.current;
      if (element instanceof HTMLElement) element.focus();
      else document.querySelector<HTMLElement>("[data-guide] button")?.focus();
    };
    window.addEventListener("pointerdown", onPress, true);
    window.addEventListener("click", onClick, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.clearTimeout(shaking);
      window.removeEventListener("pointerdown", onPress, true);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, []);

  return shown;
}
