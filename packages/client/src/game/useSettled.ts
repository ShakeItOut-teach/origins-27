import { useCallback, useRef } from "react";
import { tokenMs } from "./tokens";

export interface Settled {
  readonly ready: () => boolean;
  readonly mark: () => void;
}

export function useSettled(wait: "--dur-appear" | "--dur-party-again"): Settled {
  const since = useRef(Number.NEGATIVE_INFINITY);
  const mark = useCallback(() => {
    since.current = performance.now();
  }, []);
  const ready = useCallback(() => performance.now() - since.current >= tokenMs(wait), [wait]);
  return { ready, mark };
}
