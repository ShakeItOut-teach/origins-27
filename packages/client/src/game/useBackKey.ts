import { useEffect, useEffectEvent, useState } from "react";
import { holdBack } from "./backKey";
import { trailAfter } from "./backTrail";

export function useBackKey(leave: (() => void) | undefined, steps = 1, isPage = false): void {
  const readLeave = useEffectEvent(() => leave);
  const readSteps = useEffectEvent(() => steps);
  const isOpen = steps > 0;
  useEffect(
    () =>
      isOpen ? holdBack({ leave: () => readLeave(), steps: () => readSteps(), isPage }) : undefined,
    [isOpen, isPage],
  );
}

export function useBackTrail<T>(current: T, show: (to: T) => void): void {
  const [{ trail, last }, setKept] = useState<{ readonly trail: readonly T[]; readonly last: T }>({
    trail: [],
    last: current,
  });
  if (!Object.is(last, current))
    setKept({ trail: trailAfter(trail, last, current), last: current });
  useBackKey(() => {
    const [to] = trail.slice(-1);
    if (to !== undefined) show(to);
  }, trail.length);
}
