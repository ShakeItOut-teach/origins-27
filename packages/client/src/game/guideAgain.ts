import type { PlayerState } from "@o27/core";
import { useEffect, useRef, useState } from "react";
import { noteGesture } from "./gestures";
import { frontVeil } from "./guideHold";
import { LAST_GUIDED_TIER } from "./guideSteps";

export const AGAIN_MS = 60_000;
const LOOK_MS = 1_000;

export interface AgainInput {
  readonly state: PlayerState;
  readonly paused: boolean;
  readonly shown: () => void;
}

const movesAlone = ({ construction, training, sorties }: PlayerState): boolean =>
  construction !== null || training !== null || sorties.length > 0;

const progressOf = (state: PlayerState): string =>
  JSON.stringify([
    ...[state.tier, state.organelles, state.construction, state.buildQueue, state.training],
    ...[state.troops, state.counters, state.reports.length, state.heroes],
  ]);

type Phase = "waiting" | "offered" | "over";

export function useAgain(input: AgainInput): boolean {
  const latest = useRef(input);
  latest.current = input;
  const [phase, setPhase] = useState<Phase>("waiting");
  const progress = progressOf(input.state);
  const isIdle = !movesAlone(input.state) && input.state.tier < LAST_GUIDED_TIER;
  const offeredAt = useRef<string | null>(null);

  useEffect(() => {
    if (phase !== "waiting" || !isIdle) return undefined;
    let idle = 0;
    const timer = window.setInterval(() => {
      if (document.hidden || latest.current.paused || frontVeil() !== null) return;
      idle += LOOK_MS;
      if (idle < AGAIN_MS) return;
      offeredAt.current = progress;
      noteGesture("welcomeAgain");
      latest.current.shown();
      setPhase("offered");
    }, LOOK_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [phase, isIdle, progress]);

  const isPast = phase === "offered" && offeredAt.current !== progress;
  useEffect(() => {
    if (isPast) setPhase("over");
  }, [isPast]);
  return phase === "offered" && !isPast && !input.paused;
}
