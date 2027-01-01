import { FRAME } from "./tutorialFrame";
import type { Span } from "./tutorialReveal";

export const ASIDE = "data-tuto-aside";
const LOOK_MS = 200;
const ABOVE = 38;
const BESIDE = 32;
const AWAY = 44;

export type Aside = "left" | "right";

export function asideOf(box: Span, room: Span, isLabelAbove: boolean): Aside | null {
  const high = isLabelAbove ? room.bottom - box.bottom : box.top - room.top;
  const wide = box.left - room.left;
  if (high >= ABOVE && wide >= BESIDE) return null;
  return wide >= AWAY ? "left" : "right";
}

function settle(): void {
  for (const spot of document.querySelectorAll(`.map-spot[${FRAME}]`)) {
    const map = spot.closest(".map-view");
    if (map === null) continue;
    const isLabelAbove = spot.querySelector(".is-above") !== null;
    const aside = asideOf(spot.getBoundingClientRect(), map.getBoundingClientRect(), isLabelAbove);
    if (aside === null) spot.removeAttribute(ASIDE);
    else spot.setAttribute(ASIDE, aside);
  }
}

export function keepGuideInside(): () => void {
  settle();
  const timer = window.setInterval(settle, LOOK_MS);
  return () => {
    window.clearInterval(timer);
  };
}
