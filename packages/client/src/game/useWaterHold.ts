/**
 * L'appui long sur l'eau de la coupe (ADR 0143, point 11.5) : un doigt gardé sur l'eau, ou le clic
 * droit, choisit la case touchée. Un doigt qui bouge reste un défilement. Les écouteurs sont posés
 * à la main sur la coupe (comme ceux du pincement) : ce n'est pas un bouton, et le clavier choisit
 * une case par « Aller à » (G-19).
 */
import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import type { Point } from "./cutLayout";
import { browserWait, pressHold } from "./pressHold";

/** Ce qu'on garde du doigt : l'eau, pas une cible, une carte ou votre cellule. */
const onWater = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest("button, a, input, .cut-card") === null;

/** `pick` reçoit le point touché, relatif au coin de la coupe ; `null` : l'eau ne fait rien. */
export function useWaterHold(
  lame: RefObject<HTMLElement | null>,
  pick: ((local: Point) => void) | null,
): void {
  const latest = useRef(pick);
  latest.current = pick;
  const on = pick !== null;
  useEffect(() => {
    const element = lame.current;
    if (element === null || !on) return undefined;
    let at = { x: 0, y: 0 };
    const choose = (x: number, y: number): void => {
      const box = element.getBoundingClientRect();
      latest.current?.({ x: x - box.left, y: y - box.top });
    };
    const hold = pressHold(browserWait, () => {
      choose(at.x, at.y);
    });
    const down = (event: PointerEvent): void => {
      if (event.button !== 0 || !onWater(event.target)) return;
      at = { x: event.clientX, y: event.clientY };
      hold.down(event.clientX, event.clientY);
    };
    const move = (event: PointerEvent): void => {
      hold.move(event.clientX, event.clientY);
    };
    const menu = (event: MouseEvent): void => {
      if (!onWater(event.target)) return;
      event.preventDefault();
      choose(event.clientX, event.clientY);
    };
    const listeners = [
      ["pointerdown", down],
      ["pointermove", move],
      ["pointerup", hold.up],
      ["pointercancel", hold.up],
      ["contextmenu", menu],
    ] as const;
    for (const [name, listener] of listeners)
      element.addEventListener(name, listener as EventListener);
    return () => {
      hold.up();
      for (const [name, listener] of listeners) {
        element.removeEventListener(name, listener as EventListener);
      }
    };
  }, [lame, on]);
}
