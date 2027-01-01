import { useCallback, useEffect, useRef, useState } from "react";
import type { PlayerState } from "@o27/core";
import type { TutorialId } from "@o27/data";
import type { GuideDesk } from "./guideDesk";
import { findAim, isDueAgain, lockOn, lookOf, newHold, pointAt } from "./guideHold";
import type { Hold } from "./guideHold";
import { dueChapter, guideStep } from "./guideSteps";
import type { GuideAim, GuideStep } from "./guideSteps";
import { watchTouches } from "./guideTouch";
import { moveFrame } from "./tutorialFrame";

const LOOK_MS = 200;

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

function sideOf(element: Element | null): GuideShown["side"] {
  if (element === null) return "middle";
  const box = element.getBoundingClientRect();
  return box.top + box.height / 2 > window.innerHeight / 2 ? "top" : "bottom";
}

const sameShown = (one: GuideShown | null, other: GuideShown | null): boolean =>
  one === other || JSON.stringify(one) === JSON.stringify(other);

function nextShown(before: GuideShown | null, step: GuideStep, held: Hold): GuideShown | null {
  const { aim, element, lock } = held;
  if (aim === null) return before === null ? null : { ...before, open: lock.open };
  return { step: step.id, chapter: step.chapter, aim, side: sideOf(element), open: lock.open };
}

function enter(held: Hold, step: GuideStep, desk: GuideDesk, now: number): void {
  if (step === held.step) return;
  held.step = step;
  held.stepAt = now;
  held.missingAt = null;
  desk.show(step.tabs ?? [], step.reports === true);
}

function guideNow(held: Hold, { state, desk, clock, learned }: GuideInput): GuideStep | null {
  const now = clock();
  const view = lookOf(state, desk.get().seen);
  const due = dueChapter(view);
  if (due !== null && isDueAgain(held, due, now)) learned(due);
  const step = guideStep(view);
  if (step === null) {
    if (due === null) desk.stop();
    return null;
  }
  enter(held, step, desk, now);
  const found = findAim(held, step, view, now);
  pointAt(held, found?.element ?? null, now);
  lockOn(held, step, found, now);
  return step;
}

export function useGuide(input: GuideInput): GuideShown | null {
  const latest = useRef(input);
  latest.current = input;
  const [shown, setShown] = useState<GuideShown | null>(null);
  const [held] = useState(newHold);

  const look = useCallback((): void => {
    const step = latest.current.paused ? null : guideNow(held, latest.current);
    if (step === null) {
      pointAt(held, null, latest.current.clock());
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
      moveFrame(held.element, null);
      held.element = null;
    };
  }, [held, look]);
  useEffect(
    () =>
      watchTouches({
        held,
        isPaused: () => latest.current.paused,
        see: (step) => {
          latest.current.desk.see(step);
        },
      }),
    [held],
  );

  return shown;
}
