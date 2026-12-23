import { useLayoutEffect, useRef } from "react";
import type { Spot } from "./mapFocus";

export function useCellMoved({ x, y }: Spot, moved: () => void): void {
  const lived = useRef({ x, y });
  const latest = useRef(moved);
  latest.current = moved;
  useLayoutEffect(() => {
    if (lived.current.x === x && lived.current.y === y) return;
    lived.current = { x, y };
    latest.current();
  }, [x, y]);
}
