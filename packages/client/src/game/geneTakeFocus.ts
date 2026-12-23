import { useEffect, useRef } from "react";
import type { RefObject } from "react";

export type TakeStep = "take" | "sure";

export function stepFocus(was: TakeStep, now: TakeStep, lost: boolean): TakeStep | null {
  return was === now || !lost ? null : now;
}

export function useTakeFocus(
  step: TakeStep,
): Readonly<Record<TakeStep, RefObject<HTMLButtonElement | null>>> {
  const take = useRef<HTMLButtonElement>(null);
  const sure = useRef<HTMLButtonElement>(null);
  const shown = useRef(step);
  useEffect(() => {
    const active = document.activeElement;
    const target = stepFocus(shown.current, step, active === null || active === document.body);
    shown.current = step;
    if (target !== null) (target === "sure" ? sure : take).current?.focus({ preventScroll: true });
  }, [step]);
  return { take, sure };
}
