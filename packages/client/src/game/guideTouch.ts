import { comeIntoView } from "./guideHold";
import type { Hold } from "./guideHold";
import { isControl, readTouch, touched } from "./guideLock";

const SHAKE = "data-tuto-shake";
const SHAKE_MS = 720;

interface Watch {
  readonly held: Hold;
  readonly isPaused: () => boolean;
  readonly see: (step: string) => void;
}

const refuse = (event: Event): void => {
  event.preventDefault();
  event.stopImmediatePropagation();
};

export function watchTouches({ held, isPaused, see }: Watch): () => void {
  let shaking = 0;
  const shake = (): void => {
    const { element } = held;
    if (element !== null) comeIntoView(element);
    const moved = [element, document.querySelector("[data-guide]")];
    for (const one of moved) one?.setAttribute(SHAKE, "");
    window.clearTimeout(shaking);
    shaking = window.setTimeout(() => {
      for (const one of document.querySelectorAll(`[${SHAKE}]`)) one.removeAttribute(SHAKE);
    }, SHAKE_MS);
  };
  const touchOf = (event: Event): "aim" | "free" | "stray" => {
    const { element, lock, closing } = held;
    if (closing || isPaused() || !(event.target instanceof Element)) return "free";
    return readTouch(event.target, element, lock.open);
  };
  const onPress = (event: Event): void => {
    if (touchOf(event) !== "stray") return;
    if (event.target instanceof Element && isControl(event.target)) refuse(event);
  };
  const onClick = (event: MouseEvent): void => {
    const touch = touchOf(event);
    if (touch === "free") return;
    held.lock = touched(held.lock, touch === "aim");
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
    else document.querySelector<HTMLElement>("[data-guide] button")?.focus();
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
