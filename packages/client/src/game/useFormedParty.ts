import { useEffect, useEffectEvent, useRef, useState } from "react";
import { noteGesture } from "./gestures";
import type { Reveal } from "./heroReveal";
import { askCue } from "./soundAsk";
import { revealCue } from "./soundCues";
import { cueMs, showMs, useReadPause } from "./useCapsuleRun";
import { useStillness } from "./useStillness";

export interface FormedParty {
  readonly calm: boolean;
  readonly touch: () => void;
  readonly end: () => void;
}

export function useFormedParty(reveal: Reveal, onDone: () => void): FormedParty {
  const still = useStillness();
  const [settled, setSettled] = useState(false);
  const calm = still || settled;
  const leave = useReadPause(calm, onDone);
  const rung = useRef(false);
  const ring = (): void => {
    if (rung.current) return;
    rung.current = true;
    askCue(revealCue(reveal));
  };
  const onCue = useEffectEvent(ring);
  useEffect(() => {
    noteGesture("heroFormed");
  }, []);
  useEffect(() => {
    const cue = window.setTimeout(
      () => {
        onCue();
      },
      still ? 0 : cueMs(reveal),
    );
    const rest = window.setTimeout(setSettled, showMs(reveal), true);
    return () => {
      window.clearTimeout(cue);
      window.clearTimeout(rest);
    };
  }, [reveal, still]);
  const cutShort = (): void => {
    ring();
    if (!calm) noteGesture("heroPartySkip");
  };
  return {
    calm,
    touch() {
      if (calm) {
        leave();
        return;
      }
      cutShort();
      setSettled(true);
    },
    end() {
      cutShort();
      onDone();
    },
  };
}
