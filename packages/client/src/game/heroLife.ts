import { useEffect, useState, useSyncExternalStore } from "react";
import type { RefObject } from "react";
import { onSheets, sheetOpen } from "./dialogFocus";
import { onReducedMotionChange, reducedMotion } from "./motion";

export type HeroStage = "place" | "sheet";

export function mayLive(stage: HeroStage, covered: boolean, reduced: boolean): boolean {
  return !reduced && (stage === "sheet" || !covered);
}

export function useHeroLife(stage: HeroStage, paper: RefObject<HTMLElement | null>): boolean {
  const reduced = useSyncExternalStore(onReducedMotionChange, reducedMotion, reducedMotion);
  const covered = useSyncExternalStore(onSheets, sheetOpen, sheetOpen);
  const [seen, setSeen] = useState(true);
  useEffect(() => {
    const node = paper.current;
    if (node === null || typeof IntersectionObserver === "undefined") return undefined;
    const watch = new IntersectionObserver((entries) => {
      setSeen(entries.at(-1)?.isIntersecting !== false);
    });
    watch.observe(node);
    return () => {
      watch.disconnect();
    };
  }, [paper]);
  return seen && mayLive(stage, covered, reduced);
}
