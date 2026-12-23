import { useEffect, useRef } from "react";
import type { RefObject } from "react";

export function useReveal(
  open: boolean,
  block: "nearest" | "start" = "nearest",
): RefObject<HTMLDivElement | null> {
  const shown = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) shown.current?.scrollIntoView({ block });
  }, [open, block]);
  return shown;
}
