import { useLayoutEffect } from "react";
import type { RefObject } from "react";

const ROOM = "--guide-room";
const SHIFT = "--guide-shift";
const CLEAR_PX = 8;
const KEPT = '[data-testid="map-home"], .map-spot.is-aimed';

interface Placed {
  readonly top: number;
  readonly high: number;
  readonly label: number;
}

export function shiftFor(placed: readonly Placed[], ceiling: number): number {
  const lowest = Math.max(0, ...placed.map(({ top, high, label }) => top + high / 2 + label));
  return Math.max(0, Math.ceil(lowest + CLEAR_PX - ceiling));
}

function shiftNow(guide: HTMLElement): number {
  const drop = document.querySelector<HTMLElement>(".map-view:not([hidden]) .map-drop");
  const view = drop?.parentElement ?? null;
  if (drop === null || view === null) return 0;
  const from = view.getBoundingClientRect().top;
  const placed = [...drop.querySelectorAll<HTMLElement>(KEPT)].map((one) => ({
    top: from + one.offsetTop,
    high: one.offsetHeight,
    label: one.querySelector<HTMLElement>(".map-label")?.offsetHeight ?? 0,
  }));
  return shiftFor(placed, guide.getBoundingClientRect().top);
}

export function useGuideShift(guide: RefObject<HTMLElement | null>, waits: boolean): void {
  useLayoutEffect(() => {
    const { current } = guide;
    if (current === null) return;
    const { style } = document.documentElement;
    style.setProperty(ROOM, `${String(current.offsetHeight)}px`);
    style.setProperty(SHIFT, `${String(waits ? shiftNow(current) : 0)}px`);
  });
  useLayoutEffect(
    () => () => {
      const { style } = document.documentElement;
      style.removeProperty(ROOM);
      style.removeProperty(SHIFT);
    },
    [],
  );
}
