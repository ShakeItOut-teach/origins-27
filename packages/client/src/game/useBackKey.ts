import { createContext, useContext, useEffect, useEffectEvent, useState } from "react";
import { holdBack } from "./backKey";
import type { BackWay } from "./backKey";
import { trailAfter } from "./backTrail";
import { refocus } from "./refocus";

export const OnScreen = createContext(true);

export function useBackKey(
  leave: (() => void) | undefined,
  steps = 1,
  { isPage = false, isFront = false }: Partial<Pick<BackWay, "isPage" | "isFront">> = {},
): void {
  const readLeave = useEffectEvent(() => leave);
  const readSteps = useEffectEvent(() => steps);
  const isOpen = useContext(OnScreen) && steps > 0;
  useEffect(
    () =>
      isOpen
        ? holdBack({ leave: () => readLeave(), steps: () => readSteps(), isPage, isFront })
        : undefined,
    [isOpen, isPage, isFront],
  );
}

export function useBackTrail<T extends string>(
  current: T,
  show: (to: T) => void,
  { tabs, isShown = true }: { readonly tabs: string; readonly isShown?: boolean },
): void {
  const [{ trail, last }, setKept] = useState<{ readonly trail: readonly T[]; readonly last: T }>({
    trail: [],
    last: current,
  });
  if (!Object.is(last, current))
    setKept({ trail: trailAfter(trail, last, current), last: current });
  useBackKey(
    () => {
      const [to] = trail.slice(-1);
      if (to === undefined) return;
      show(to);
      refocus(`[data-testid="${tabs}-${to}"]`, { preventScroll: true });
    },
    isShown ? trail.length : 0,
  );
}
