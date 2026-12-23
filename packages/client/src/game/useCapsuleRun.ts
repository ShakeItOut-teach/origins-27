import { useEffect, useReducer, useState, useSyncExternalStore } from "react";
import { FIRST_STEP, capsuleStep } from "./capsuleSteps";
import type { CapsuleAction, CapsuleSteps } from "./capsuleSteps";
import { noteGesture } from "./gestures";
import { PARTIES, isUnlocked, partyLevel } from "./hatchParty";
import type { Reveal } from "./heroReveal";
import { rarityOf } from "./heroView";
import { onReducedMotionChange, reducedMotion } from "./motion";
import { askCue } from "./soundAsk";
import type { Cue } from "./soundCues";
import { tokenMs } from "./tokens";

export function showMs(reveal: Reveal): number {
  const level = partyLevel(reveal, rarityOf(reveal.hero));
  return tokenMs(level === null ? "--dur-chest" : PARTIES[level].duration);
}

export function revealCue(reveal: Reveal): Cue {
  if (reveal.kind === "cells") return "harvest";
  return isUnlocked(reveal) ? "win" : "reward";
}

export function cueMs(reveal: Reveal): number {
  const gathers = partyLevel(reveal, rarityOf(reveal.hero)) === "mythic";
  return gathers ? tokenMs("--dur-gather") : 0;
}

export function waitMs(steps: CapsuleSteps, reveal: Reveal, still: boolean): number | null {
  if (steps.done || steps.moment === "closed") return null;
  if (steps.moment === "shaking") return still ? 0 : tokenMs("--dur-chest-shake");
  if (!steps.chain) return null;
  return (still ? 0 : showMs(reveal)) + tokenMs("--dur-read");
}

export interface CapsuleRun {
  readonly steps: CapsuleSteps;
  readonly calm: boolean;
  readonly next: () => void;
  readonly chain: () => void;
  readonly touch: () => void;
}

export function useCapsuleRun(reveals: readonly Reveal[]): CapsuleRun {
  const total = reveals.length;
  const [steps, act] = useReducer(
    (current: CapsuleSteps, action: CapsuleAction) => capsuleStep(current, action, total),
    FIRST_STEP,
  );
  const still = useSyncExternalStore(onReducedMotionChange, reducedMotion, () => false);
  const [calmAt, setCalmAt] = useState(-1);
  const reveal = reveals[steps.index];
  const open = steps.moment === "open" && !steps.done;
  const calm = open && (still || calmAt === steps.index);

  useEffect(() => {
    const wait = reveal === undefined ? null : waitMs(steps, reveal, still);
    if (wait === null) return undefined;
    const timer = window.setTimeout(act, wait, "tick");
    return () => {
      window.clearTimeout(timer);
    };
  }, [steps, reveal, still]);

  useEffect(() => {
    if (!open || reveal === undefined) return undefined;
    const cue = window.setTimeout(askCue, still ? 0 : cueMs(reveal), revealCue(reveal));
    const timer = window.setTimeout(setCalmAt, showMs(reveal), steps.index);
    return () => {
      window.clearTimeout(cue);
      window.clearTimeout(timer);
    };
  }, [open, reveal, steps.index, still]);

  const next = (): void => {
    if (steps.index + 1 < total) noteGesture("heroCapsule");
    act("next");
  };
  const chain = (): void => {
    noteGesture("heroChain");
    act("chain");
  };
  const touch = (): void => {
    if (!open) {
      if (steps.moment === "closed") noteGesture("heroCapsule");
      act("touch");
    } else if (calm) next();
    else {
      noteGesture("heroPartySkip");
      setCalmAt(steps.index);
    }
  };
  return { steps, calm, next, chain, touch };
}
