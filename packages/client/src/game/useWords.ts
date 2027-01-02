import type { PlayerState } from "@o27/core";
import { useCallback, useEffect, useState } from "react";
import { needsArrival } from "./arrival";
import { saveScience, savedScience } from "./text";

const isUntouched = ({ organelles, construction }: PlayerState): boolean =>
  organelles.mitochondrion === 0 && construction === null;

export function useWords(
  state: PlayerState,
  ready: boolean,
): readonly [boolean, (real: boolean) => void] {
  const [choice, setChoice] = useState(() => savedScience(window.localStorage));
  const choose = useCallback((real: boolean): void => {
    saveScience(window.localStorage, real);
    setChoice(real);
  }, []);
  const isNew = isUntouched(state);
  const waits = !ready || choice !== null || needsArrival(state);
  useEffect(() => {
    if (!waits) choose(!isNew);
  }, [waits, isNew, choose]);
  return [choice ?? !isNew, choose];
}
