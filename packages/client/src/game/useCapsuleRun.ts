import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";
import { FIRST_STEP, capsuleStep, hasSummary } from "./capsuleSteps";
import type { CapsuleAction, CapsulePace, CapsuleSteps } from "./capsuleSteps";
import { noteGesture } from "./gestures";
import { PARTIES, partyLevel } from "./hatchParty";
import type { Reveal } from "./heroReveal";
import { rarityOf } from "./heroView";
import { restMs } from "./revealTiming";
import { askCue } from "./soundAsk";
import { revealCue } from "./soundCues";
import { tokenMs } from "./tokens";
import { useStillness } from "./useStillness";

const partyOf = (reveal: Reveal) => partyLevel(reveal, rarityOf(reveal.hero));

export function showMs(reveal: Reveal): number {
  const level = partyOf(reveal);
  const party = level === null ? 0 : tokenMs(PARTIES[level].duration);
  return Math.max(party, restMs(reveal));
}

export function cueMs(reveal: Reveal): number {
  return partyOf(reveal) === "mythic" ? tokenMs("--dur-gather") : 0;
}

export function waitMs(steps: CapsuleSteps, reveal: Reveal, still: boolean): number | null {
  if (steps.done || steps.moment === "closed") return null;
  if (steps.moment === "shaking") return still ? 0 : tokenMs("--dur-chest-shake");
  if (!steps.chain) return null;
  return (still ? 0 : showMs(reveal)) + tokenMs("--dur-read");
}

export function useReadPause(shown: boolean, onEnd: () => void): () => void {
  const [read, setRead] = useState(false);
  useEffect(() => {
    if (!shown) return undefined;
    const timer = window.setTimeout(setRead, tokenMs("--dur-read"), true);
    return () => {
      window.clearTimeout(timer);
    };
  }, [shown]);
  return () => {
    if (read) onEnd();
  };
}

export interface CapsuleRun {
  readonly steps: CapsuleSteps;
  readonly calm: boolean;
  readonly next: () => void;
  readonly chain: () => void;
  readonly touch: () => void;
  readonly end: () => void;
}

function useSummaryNote(summed: boolean): void {
  useEffect(() => {
    if (summed) noteGesture("heroSummary");
  }, [summed]);
}

const SHAKEN: CapsuleSteps = { ...FIRST_STEP, moment: "shaking" };

export function useCapsuleRun(
  reveals: readonly Reveal[],
  onEnd: () => void,
  pace?: CapsulePace,
): CapsuleRun {
  const total = reveals.length;
  const summary = hasSummary(total);
  const atOnce = summary && pace === "all";
  const [steps, act] = useReducer(
    (current: CapsuleSteps, action: CapsuleAction) => capsuleStep(current, action, total),
    atOnce ? SHAKEN : FIRST_STEP,
  );
  const still = useStillness();
  const [calmAt, setCalmAt] = useState(-1);
  const reveal = reveals[steps.index];
  const open = steps.moment === "open" && !steps.done;
  const calm = open && (still || calmAt === steps.index);
  const rung = useRef(-1);
  const ring = (): void => {
    if (!open || reveal === undefined || rung.current === steps.index) return;
    rung.current = steps.index;
    askCue(revealCue(reveal));
  };
  const onCue = useEffectEvent(ring);

  useEffect(() => {
    const wait = reveal === undefined ? null : waitMs(steps, reveal, still);
    if (wait === null) return undefined;
    const timer = window.setTimeout(act, wait, atOnce ? "all" : "tick");
    return () => {
      window.clearTimeout(timer);
    };
  }, [steps, reveal, still, atOnce]);

  useEffect(() => {
    if (!open || reveal === undefined) return undefined;
    const cue = window.setTimeout(
      () => {
        onCue();
      },
      still ? 0 : cueMs(reveal),
    );
    const timer = window.setTimeout(setCalmAt, showMs(reveal), steps.index);
    return () => {
      window.clearTimeout(cue);
      window.clearTimeout(timer);
    };
  }, [open, reveal, steps.index, still]);

  useSummaryNote(steps.done && summary);
  const end = useReadPause(reveal === undefined || steps.done || (calm && !summary), onEnd);
  const cutShort = (): void => {
    ring();
    if (open && !calm && reveal !== undefined && partyOf(reveal) !== null)
      noteGesture("heroPartySkip");
  };
  const next = (): void => {
    cutShort();
    if (!summary) {
      onEnd();
      return;
    }
    if (steps.index + 1 < total) noteGesture("heroCapsule");
    act("next");
  };
  const chain = (): void => {
    cutShort();
    noteGesture("heroChain");
    act(pace === undefined ? "chain" : "all");
  };
  const touch = (): void => {
    if (!open) {
      if (steps.moment === "closed") noteGesture("heroCapsule");
      act("touch");
    } else if (calm && summary) next();
    else if (calm) end();
    else {
      cutShort();
      setCalmAt(steps.index);
    }
  };
  return { steps, calm, next, chain, touch, end };
}
