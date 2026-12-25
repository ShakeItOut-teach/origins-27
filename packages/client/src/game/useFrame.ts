import { useLayoutEffect, useState } from "react";
import type { RefObject } from "react";
import type { WorldFrame } from "./worldView";

export const EMPTY_FRAME: WorldFrame = { width: 0, height: 0 };

export function useFrame(clip: RefObject<HTMLElement | null>, shown = true): WorldFrame {
  const [frame, setFrame] = useState(EMPTY_FRAME);
  useLayoutEffect(() => {
    const element = clip.current;
    if (element === null || !shown) return;
    const measure = (): void => {
      const next = { width: element.clientWidth, height: element.clientHeight };
      if (next.width === 0 || next.height === 0) return;
      setFrame((now) => (now.width === next.width && now.height === next.height ? now : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [clip, shown]);
  return frame;
}
