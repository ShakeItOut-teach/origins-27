import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { FIXED_BARS, screenRoom } from "./tutorialReveal";
import type { Span } from "./tutorialReveal";

export const WAITS = "[data-waits]";

interface Waits {
  readonly getBoundingClientRect: () => Span;
  readonly scrollIntoView: (options: ScrollIntoViewOptions) => void;
}

export function showWaiting(
  waits: readonly Waits[],
  height: number,
  bars: readonly Span[],
): boolean {
  const seen = waits.some((one) => {
    const box = one.getBoundingClientRect();
    const room = screenRoom(height, bars, box);
    return box.top >= room.top && box.bottom <= room.bottom;
  });
  if (seen || waits[0] === undefined) return false;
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
    showWaiting(
      [...root.current.querySelectorAll(WAITS)],
      window.innerHeight,
      [...document.querySelectorAll(FIXED_BARS)].map((bar) => bar.getBoundingClientRect()),
    );
  }, [root, end]);
  return {
    focusBack: () => {
      const next = toTop.current ? null : root.current?.querySelector<HTMLElement>(WAITS);
      return next ?? root.current;
    },
    closed: (to) => {
      toTop.current = to === "top";
      setEnd({ to });
    },
  };
}
