import { useCallback, useEffect, useRef, useState } from "react";
import type { PlayerState } from "@o27/core";
import type { TutorialId } from "@o27/data";
import type { GuideDesk } from "./guideDesk";
import {
  findAim,
  isBehindFront,
  isDueAgain,
  isReading,
  light,
  lockOn,
  lookOf,
  newHold,
  pointAt,
} from "./guideHold";
import type { Hold } from "./guideHold";
import { dueChapter, guideStep } from "./guideSteps";
import type { GuideAim, GuideStep } from "./guideAim";
import type { Stray } from "./guideRefusal";
import { watchTouches } from "./guideTouch";
import { moveFrame } from "./tutorialFrame";
import type { Box } from "./tutorialReveal";

const LOOK_MS = 200;
const ROOM_PX = 72;
const LEAVE_PX = 60;
const CLEAR_PX = 12;

export interface GuideShown {
  readonly step: string;
  readonly chapter: TutorialId;
  readonly aim: GuideAim;
  readonly open: boolean;
  readonly lift: number;
}

export interface GuideInput {
  readonly state: PlayerState;
  readonly desk: GuideDesk;
  readonly paused: boolean;
  readonly learned: (chapter: TutorialId) => void;
  readonly stray: (stray: Stray) => void;
}

export function liftOver(box: Box | null, height: number): number {
  const floor = height - ROOM_PX;
  if (box === null || box.top >= floor || box.bottom <= floor - LEAVE_PX) return 0;
  return Math.round(Math.min(height - box.top + CLEAR_PX, height / 2));
}

export function liftClear(target: Box | null, tray: Box | null, height: number): number {
  if (target === null || tray === null) return liftOver(target, height);
  const lift = height - tray.top + CLEAR_PX;
  const foot = height - lift;
  const hides = target.top < foot && target.bottom > foot - LEAVE_PX;
  return Math.round(hides ? height - target.top + CLEAR_PX : lift);
}

const sameShown = (one: GuideShown | null, other: GuideShown | null): boolean =>
  one === other || JSON.stringify(one) === JSON.stringify(other);

function nextShown(before: GuideShown | null, step: GuideStep, held: Hold): GuideShown | null {
  const { aim, element, lock } = held;
  const { open } = lock;
  const isShown = open && typeof aim?.at === "string";
  const box = isShown ? (element?.getBoundingClientRect() ?? null) : null;
  const tray = document.querySelector(".troop-tray")?.getBoundingClientRect() ?? null;
  const lift = liftClear(box, tray, window.innerHeight);
  if (aim === null) return before === null ? null : { ...before, open, lift };
  return { step: step.id, chapter: step.chapter, aim, open, lift };
}

function enter(held: Hold, step: GuideStep, desk: GuideDesk, now: number): void {
  if (step === held.step) return;
  held.step = step;
  held.stepAt = now;
  held.missingAt = null;
  desk.show(step.tabs ?? [], step.reports === true, step.builds ?? null);
}

function guideNow(held: Hold, { state, desk, learned }: GuideInput): GuideStep | null {
  const now = performance.now();
  const view = lookOf(state, desk.get().seen);
  const due = dueChapter(view);
  if (due !== null && isDueAgain(held, due, now)) learned(due);
  const step = guideStep(view);
  if (step === null) {
    if (due === null) desk.stop();
    return null;
  }
  const next = step === held.step ? findAim(held, step, view, now) : null;
  if (held.step !== null && isReading(held, next, now)) return held.step;
  enter(held, step, desk, now);
  const found = findAim(held, step, view, now);
  light(held, found?.lit ?? null);
  pointAt(held, found?.element ?? null, now);
  lockOn(held, step, found, now);
  return step;
}

export function useGuide(
  input: GuideInput,
): readonly [GuideShown | null, (reading: boolean) => void] {
  const latest = useRef(input);
  latest.current = input;
  const [shown, setShown] = useState<GuideShown | null>(null);
  const [held] = useState(newHold);

  const look = useCallback((): void => {
    const isPaused = latest.current.paused || isBehindFront();
    const step = isPaused ? null : guideNow(held, latest.current);
    if (step === null) {
      light(held, null);
      pointAt(held, null, performance.now());
      setShown(null);
      return;
    }
    setShown((before) => {
      const next = nextShown(before, step, held);
      return sameShown(before, next) ? before : next;
    });
  }, [held]);

  useEffect(() => {
    look();
  });
  useEffect(() => {
    const timer = window.setInterval(look, LOOK_MS);
    return () => {
      window.clearInterval(timer);
      light(held, null);
      moveFrame(held.element, null);
      held.element = null;
    };
  }, [held, look]);
  useEffect(
    () =>
      watchTouches({
        held,
        isPaused: () => latest.current.paused || isBehindFront(),
        see: (step) => {
          latest.current.desk.see(step);
        },
        stray: (stray) => {
          latest.current.stray(stray);
        },
      }),
    [held],
  );

  const read = useCallback(
    (reading: boolean): void => {
      held.readAt = reading ? performance.now() : null;
    },
    [held],
  );
  return [shown, read];
}
