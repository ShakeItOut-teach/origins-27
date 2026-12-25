import { useEffect, useState } from "react";
import type { RefObject } from "react";
import { fitsIn, roomOnScreen } from "./tutorialReveal";
import type { Box, Span } from "./tutorialReveal";

export const WAITS = "[data-waits]";

interface Waits {
  readonly getBoundingClientRect: () => Span;
  readonly scrollIntoView: (options: ScrollIntoViewOptions) => void;
}

type Screen = (box: Span) => Box;

function onScreen<T extends Waits>(waits: readonly T[], screen: Screen): T | undefined {
  return waits.find((one) => {
    const box = one.getBoundingClientRect();
    return fitsIn(screen(box), box);
  });
}

export function showWaiting(waits: readonly Waits[], screen: Screen): boolean {
  if (waits[0] === undefined || onScreen(waits, screen) !== undefined) return false;
  waits[0].scrollIntoView({ block: "center" });
  return true;
}

export interface WaitingView {
  readonly focusBack: () => HTMLElement | null;
  readonly closed: () => void;
}

export function useWaitingView(root: RefObject<HTMLElement | null>): WaitingView {
  const [visits, setVisits] = useState(0);
  useEffect(() => {
    if (root.current === null) return;
    showWaiting([...root.current.querySelectorAll(WAITS)], roomOnScreen);
  }, [root, visits]);
  return {
    focusBack: () => {
      const page = root.current;
      if (page === null) return page;
      const waits = [...page.querySelectorAll<HTMLElement>(WAITS)];
      return onScreen(waits, roomOnScreen) ?? waits[0] ?? page;
    },
    closed: () => {
      setVisits((before) => before + 1);
    },
  };
}
