import { CLOSERS, comeIntoView } from "./guideHold";
import type { Hold } from "./guideHold";
import { isControl, readTouch, touched } from "./guideLock";
import type { Stray } from "./guideRefusal";

const SHAKE = "data-tuto-shake";
const SHAKE_MS = 720;

interface Watch {
  readonly held: Hold;
  readonly isPaused: () => boolean;
  readonly see: (step: string) => void;
  readonly stray: (stray: Stray) => void;
}

const DRAG_PX = 10;
const HOME = ".map-view";
const LEAVES = CLOSERS.map(({ at }) => at).join(", ");

const refuse = (event: Event): void => {
  event.preventDefault();
  event.stopImmediatePropagation();
};

const settleDown = (): void => {
  for (const one of document.querySelectorAll(`[${SHAKE}]`)) one.removeAttribute(SHAKE);
};

export function watchTouches({ held, isPaused, see, stray }: Watch): () => void {
  let shaking = 0;
  let pressed = { x: 0, y: 0 };
  const shake = (): void => {
    const { element } = held;
    stray({ isWait: held.aim?.waits !== undefined, isLit: element !== null });
    if (element !== null) comeIntoView(element);
    const moved = [element, document.querySelector("[data-guide]")];
    for (const one of moved) one?.setAttribute(SHAKE, "");
    window.clearTimeout(shaking);
    shaking = window.setTimeout(settleDown, SHAKE_MS);
  };
  const isLooking = (event: Event): boolean =>
    held.aim?.waits !== undefined &&
    event.target instanceof Element &&
    event.target.closest(HOME) !== null;
  const touchOf = (event: Event): "aim" | "free" | "stray" => {
    const { element, lit, lock, closing, aim } = held;
    if (closing || isPaused() || !(event.target instanceof Element)) return "free";
    if (aim?.waits !== undefined && event.target.closest(LEAVES) !== null) return "free";
    if (aim?.also !== undefined && event.target.closest(aim.also) !== null) return "free";
    return readTouch(event.target, [element, lit], lock.free);
  };
  const onPress = (event: PointerEvent): void => {
    pressed = { x: event.clientX, y: event.clientY };
    if (touchOf(event) !== "stray" || isLooking(event)) return;
    if (event.target instanceof Element && isControl(event.target)) refuse(event);
  };
  const passOn = (event: Event): boolean => {
    const { lit, element } = held;
    if (!(event.target instanceof Element) || lit?.contains(event.target) !== true) return false;
    refuse(event);
    if (!(element instanceof HTMLElement)) return true;
    held.closing = true;
    element.click();
    held.closing = false;
    return true;
  };
  const onWait = (event: MouseEvent): void => {
    if (!(event.target instanceof Element) || !isControl(event.target)) return;
    refuse(event);
    const moved = Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y);
    if (moved < DRAG_PX) shake();
  };
  const onClick = (event: MouseEvent): void => {
    const touch = touchOf(event);
    if (touch === "free") return;
    if (held.aim?.waits !== undefined) {
      onWait(event);
      return;
    }
    held.lock = touched(held.lock, touch === "aim");
    if (touch === "aim" && passOn(event)) return;
    if (touch === "stray") {
      refuse(event);
      shake();
      return;
    }
    if (held.aim?.marks === true && held.step !== null) see(held.step.id);
  };
  const onKey = (event: KeyboardEvent): void => {
    if (event.key !== "Enter" && event.key !== " ") return;
    if (touchOf(event) !== "stray") return;
    refuse(event);
    shake();
    const { element } = held;
    if (element instanceof HTMLElement) element.focus();
    else document.querySelector<HTMLElement>("[data-guide] button:not(.guide-sound)")?.focus();
  };
  window.addEventListener("pointerdown", onPress, true);
  window.addEventListener("click", onClick, true);
  window.addEventListener("keydown", onKey, true);
  return () => {
    window.clearTimeout(shaking);
    window.removeEventListener("pointerdown", onPress, true);
    window.removeEventListener("click", onClick, true);
    window.removeEventListener("keydown", onKey, true);
  };
}
