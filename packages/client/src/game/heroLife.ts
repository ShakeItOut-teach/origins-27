import { useEffect, useState, useSyncExternalStore } from "react";
import type { RefObject } from "react";
import { onReducedMotionChange, reducedMotion } from "./motion";

export type HeroStage = "place" | "sheet";

let sheets = 0;
const told = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  told.add(listener);
  return () => {
    told.delete(listener);
  };
}

const sheetOpen = (): boolean => sheets > 0;

function openSheet(): () => void {
  const change = (by: number): void => {
    sheets += by;
    for (const tell of told) tell();
  };
  change(1);
  return () => {
    change(-1);
  };
}

export function mayLive(stage: HeroStage, covered: boolean, reduced: boolean): boolean {
  return !reduced && (stage === "sheet" || !covered);
}

export function useHeroLife(stage: HeroStage, paper: RefObject<HTMLElement | null>): boolean {
  const reduced = useSyncExternalStore(onReducedMotionChange, reducedMotion, reducedMotion);
  const covered = useSyncExternalStore(subscribe, sheetOpen, sheetOpen);
  const [seen, setSeen] = useState(true);
  useEffect(() => (stage === "sheet" ? openSheet() : undefined), [stage]);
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
