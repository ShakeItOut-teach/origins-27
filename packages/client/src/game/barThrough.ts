/**
 * La barre des compteurs ne se touche pas (ADR 0091) : le doigt passe au travers, jusqu'à la
 * carte ou la cellule dessous. On compte chaque toucher qui la traverse pour atteindre une
 * planche (la cellule, la goutte, l'océan) : le geste `barThrough` (règle C-17). La logique est
 * en fonctions simples, testées ; le hook ne fait que la brancher.
 */
import { useEffect } from "react";
import { noteGesture } from "./gestures";

/** Ce qu'il faut savoir de la barre : où elle est à l'écran. */
export interface BarBox {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
}

/** Le toucher en (x, y) traverse la barre et tombe sur une planche. */
export function throughBar(x: number, y: number, bar: BarBox, onPlate: boolean): boolean {
  return onPlate && y >= bar.top && y < bar.bottom && x >= bar.left && x < bar.right;
}

/** Ce qu'il faut savoir d'un toucher : où, et ce qu'il touche. */
export interface Touch {
  readonly clientX: number;
  readonly clientY: number;
  readonly target: EventTarget | null;
}

/** La planche que touche le doigt : la cellule, la goutte ou l'océan. */
const PLATE = ".lens";

/** L'écoute d'un toucher : compte ceux qui traversent la barre. */
export function barToucher(bar: () => BarBox | null, note: () => void): (touch: Touch) => void {
  return (touch) => {
    const box = bar();
    if (box === null) return;
    const target = touch.target as { closest?: (selector: string) => unknown } | null;
    const onPlate = typeof target?.closest === "function" && target.closest(PLATE) !== null;
    if (throughBar(touch.clientX, touch.clientY, box, onPlate)) note();
  };
}

/** Branche le compte sur la barre posée à l'écran. */
export function useBarThrough(element: { readonly current: HTMLElement | null }): void {
  useEffect(() => {
    const listener = barToucher(
      () => element.current?.getBoundingClientRect() ?? null,
      () => {
        noteGesture("barThrough");
      },
    );
    window.addEventListener("pointerdown", listener, true);
    return () => {
      window.removeEventListener("pointerdown", listener, true);
    };
  }, [element]);
}
