import { hasClosest } from "./closest";
import { WINDOW_SELECTOR } from "./screenBusy";

export type TouchedPlace = "spot" | "through" | "elsewhere";

export interface HeldTouch {
  readonly type: string;
  readonly preventDefault: () => void;
  readonly stopPropagation: () => void;
}

const TOUCHES = ["pointerdown", "click", "contextmenu"] as const;

const THROUGH = `[role=tablist], ${WINDOW_SELECTOR}`;

export function touchedPlace(target: unknown): TouchedPlace {
  if (!hasClosest(target)) return "elsewhere";
  if (target.closest("[data-slide-spot]") !== null) return "spot";
  return target.closest(THROUGH) === null ? "elsewhere" : "through";
}

export interface HeldWays {
  readonly swallow: () => boolean;
  readonly release: () => void;
  readonly leave: () => void;
}

export function heldTouch(event: HeldTouch, place: TouchedPlace, ways: HeldWays): void {
  if (event.type === "pointerdown") ways.swallow();
  else if (ways.swallow()) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  if (event.type === "contextmenu") event.preventDefault();
  if (place === "spot") return;
  if (event.type !== "pointerdown") ways.release();
  if (place === "through") return;
  event.stopPropagation();
  if (event.type === "click") event.preventDefault();
}

export function keepHeld(
  screen: Pick<Window, "addEventListener" | "removeEventListener">,
  ways: HeldWays,
): () => void {
  const touch = (event: Event): void => {
    heldTouch(event, touchedPlace(event.target), ways);
  };
  const key = (event: KeyboardEvent): void => {
    if (event.key !== "Escape") return;
    if (touchedPlace(event.target) === "through") {
      ways.release();
      return;
    }
    event.stopPropagation();
    ways.leave();
  };
  for (const type of TOUCHES) screen.addEventListener(type, touch, true);
  screen.addEventListener("keydown", key, true);
  return () => {
    for (const type of TOUCHES) screen.removeEventListener(type, touch, { capture: true });
    screen.removeEventListener("keydown", key, { capture: true });
  };
}
