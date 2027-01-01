import { useCallback, useEffect, useRef, useState } from "react";
import type { PlayerState } from "@o27/core";
import type { TutorialId } from "@o27/data";
import type { GuideDesk } from "./guideDesk";
import {
  findAim,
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
import type { GuideAim, GuideStep } from "./guideSteps";
import { watchTouches } from "./guideTouch";
import { moveFrame } from "./tutorialFrame";

const LOOK_MS = 200;
const SUMMARY = ".chest-summary";

export interface GuideShown {
  readonly step: string;
  readonly chapter: TutorialId;
  readonly aim: GuideAim;
  readonly side: "top" | "bottom" | "middle" | "wait";
  readonly open: boolean;
  readonly isBack: boolean;
}

export interface GuideInput {
  readonly state: PlayerState;
  readonly desk: GuideDesk;
  readonly paused: boolean;
  readonly learned: (chapter: TutorialId) => void;
}

function sideOf(element: Element | null): GuideShown["side"] {
  if (element === null) return "middle";
  if (element.closest(SUMMARY) !== null) return "top";
  const box = element.getBoundingClientRect();
  return box.top + box.height / 2 > window.innerHeight / 2 ? "top" : "bottom";
}

const sameShown = (one: GuideShown | null, other: GuideShown | null): boolean =>
  one === other || JSON.stringify(one) === JSON.stringify(other);

function nextShown(before: GuideShown | null, step: GuideStep, held: Hold): GuideShown | null {
  const { aim, element, lit, lock } = held;
  const { open } = lock;
  const isBack = held.backAt !== null;
  if (aim === null) return before === null ? null : { ...before, open, isBack };
  const side = aim.waits === undefined ? sideOf(aim.at === null ? lit : element) : "wait";
  return { step: step.id, chapter: step.chapter, aim, side, open, isBack };
}

function enter(held: Hold, step: GuideStep, desk: GuideDesk, now: number): void {
  if (step === held.step) return;
  held.step = step;
  held.stepAt = now;
  held.missingAt = null;
  desk.show(step.tabs ?? [], step.reports === true);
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
    const step = latest.current.paused ? null : guideNow(held, latest.current);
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
        isPaused: () => latest.current.paused,
        see: (step) => {
          latest.current.desk.see(step);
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
