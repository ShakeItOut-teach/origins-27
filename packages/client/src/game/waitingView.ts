import { useEffect, useRef, useState } from "react";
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
  readonly closed: (to: "waiting" | "top") => void;
}

export function useWaitingView(root: RefObject<HTMLElement | null>): WaitingView {
  const [end, setEnd] = useState<{ readonly to: "waiting" | "top" }>({ to: "waiting" });
  const toTop = useRef(false);
  useEffect(() => {
    toTop.current = false;
    if (root.current === null) return;
    if (end.to === "top") {
      window.scrollTo(0, 0);
      return;
    }
    showWaiting([...root.current.querySelectorAll(WAITS)], roomOnScreen);
  }, [root, end]);
  return {
    focusBack: () => {
      const page = root.current;
      if (page === null || toTop.current) return page;
      const waits = [...page.querySelectorAll<HTMLElement>(WAITS)];
      return onScreen(waits, roomOnScreen) ?? waits[0] ?? page;
    },
    closed: (to) => {
      toTop.current = to === "top";
      setEnd({ to });
    },
  };
}
