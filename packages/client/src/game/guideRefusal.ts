import type { GuideTextKey } from "@o27/data/guide";
import { useCallback, useEffect, useState } from "react";
import { noteGesture } from "./gestures";

export const WORD_MS = 1_600;
export const VOICE_GAP_MS = 10_000;

export interface Refusal {
  readonly word: GuideTextKey | null;
  readonly aloud: boolean;
  readonly said: GuideTextKey | null;
  readonly saidAt: number;
}

export const QUIET: Refusal = { word: null, aloud: false, said: null, saidAt: 0 };

export interface Stray {
  readonly isWait: boolean;
  readonly isLit: boolean;
}

export function strayWord({ isWait, isLit }: Stray): GuideTextKey | null {
  if (isWait) return "guide.refusedWait";
  return isLit ? "guide.refused" : null;
}

export function refusalOf(before: Refusal, word: GuideTextKey, now: number): Refusal {
  if (before.word === word) return before;
  const aloud = before.said !== word || now - before.saidAt >= VOICE_GAP_MS;
  return aloud ? { word, aloud, said: word, saidAt: now } : { ...before, word, aloud };
}

export function useRefusal(): readonly [Refusal, (stray: Stray) => void] {
  const [refusal, setRefusal] = useState(QUIET);
  const [taps, setTaps] = useState(0);
  useEffect(() => {
    if (taps === 0) return undefined;
    const timer = window.setTimeout(() => {
      setRefusal((before) => ({ ...before, word: null }));
    }, WORD_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [taps]);
  const refuse = useCallback((stray: Stray): void => {
    const word = strayWord(stray);
    if (word === null) return;
    noteGesture("guideStray");
    const now = performance.now();
    setRefusal((before) => refusalOf(before, word, now));
    setTaps((count) => count + 1);
  }, []);
  return [refusal, refuse];
}
