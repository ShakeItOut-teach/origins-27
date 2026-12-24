import { useEffect, useRef } from "react";
import type { RefObject } from "react";

export function useReveal<T extends HTMLElement = HTMLDivElement>(
  open: boolean,
  block: "nearest" | "start" = "nearest",
): RefObject<T | null> {
  const shown = useRef<T>(null);
  useEffect(() => {
    if (open) shown.current?.scrollIntoView({ block });
  }, [open, block]);
  return shown;
}
