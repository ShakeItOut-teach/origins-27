import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { keepFocus } from "./dialogFocus";

export function useFocusBack(): readonly [
  RefObject<HTMLDivElement | null>,
  (ordered: boolean) => void,
] {
  const root = useRef<HTMLDivElement>(null);
  const acted = useRef(false);
  useEffect(() => {
    if (!acted.current || root.current === null) return;
    acted.current = false;
    keepFocus(root.current, document);
  });
  const act = (ordered: boolean): void => {
    acted.current = ordered;
  };
  return [root, act];
}
