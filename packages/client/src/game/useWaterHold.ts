/**
 * L'appui long sur l'eau de la coupe (ADR 0143, point 11.5) : un doigt gardé sur l'eau, ou le clic
 * droit, choisit la case touchée. Un doigt qui bouge reste un défilement. Les écouteurs sont posés
 * à la main sur la coupe (comme ceux du pincement) : ce n'est pas un bouton, et le clavier choisit
 * une case par « Aller à » (G-19). La logique est en fonctions simples, testées ; le crochet ne
 * fait que poser les écouteurs.
 */
import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import type { ScreenPoint } from "./cutLayout";
import { browserWait, pressHold } from "./pressHold";
import type { PressHold } from "./pressHold";

/** Ce qu'il faut d'un élément touché pour savoir s'il est de l'eau. */
export interface Touched {
  readonly closest: (selector: string) => unknown;
}

/** Ce qu'on garde du doigt : l'eau, pas une cible, une carte ou votre cellule. */
export function onWater(target: Touched | null): boolean {
  return target !== null && target.closest("button, a, input, .cut-card") === null;
}

/** Ce que l'appui long lit d'un événement du doigt ou du clic droit. */
export interface WaterPointer {
  readonly button: number;
  readonly clientX: number;
  readonly clientY: number;
  readonly target: Touched | null;
}

export interface WaterHandlers {
  readonly down: (event: WaterPointer) => void;
  readonly move: (event: WaterPointer) => void;
  readonly up: () => void;
  /** Le clic droit, ou l'appui long d'Android : `true` s'il faut retirer le menu du navigateur. */
  readonly menu: (event: WaterPointer) => boolean;
}

/**
 * Les gestes de l'eau, sans React : `choose` reçoit le point touché, en coordonnées de l'écran.
 * Seul le doigt principal (bouton gauche) sur l'eau lance l'attente ; le menu contextuel choisit
 * sans attendre, une seule fois si l'appui long du même doigt a déjà choisi.
 */
export function waterHandlers(
  start: (onHold: () => void) => PressHold,
  choose: (x: number, y: number) => void,
): WaterHandlers {
  let at = { x: 0, y: 0 };
  const hold = start(() => {
    choose(at.x, at.y);
  });
  return {
    down: (event) => {
      // Un autre bouton (le clic droit, avant son menu contextuel) efface l'appui d'avant.
      if (event.button !== 0) {
        hold.up();
        return;
      }
      if (!onWater(event.target)) return;
      at = { x: event.clientX, y: event.clientY };
      hold.down(event.clientX, event.clientY);
    },
    move: (event) => {
      hold.move(event.clientX, event.clientY);
    },
    up: hold.up,
    menu: (event) => {
      if (!onWater(event.target)) return false;
      if (!hold.menu()) choose(event.clientX, event.clientY);
      return true;
    },
  };
}

/** Le point touché, relatif au coin de la coupe : ce que reçoit `pick`. */
export function localPoint(
  x: number,
  y: number,
  box: { readonly left: number; readonly top: number },
): ScreenPoint {
  return { x: x - box.left, y: y - box.top };
}

/** L'élément touché, s'il en est un (le texte d'une étiquette n'en est pas). */
function touched(event: MouseEvent): WaterPointer {
  const target = event.target instanceof Element ? event.target : null;
  return { button: event.button, clientX: event.clientX, clientY: event.clientY, target };
}

/** `pick` reçoit le point touché, relatif au coin de la coupe ; `null` : l'eau ne fait rien. */
export function useWaterHold(
  lame: RefObject<HTMLElement | null>,
  pick: ((local: ScreenPoint) => void) | null,
): void {
  const latest = useRef(pick);
  latest.current = pick;
  const on = pick !== null;
  useEffect(() => {
    const element = lame.current;
    if (element === null || !on) return undefined;
    const handlers = waterHandlers(
      (onHold) => pressHold(browserWait, onHold),
      (x, y) => {
        latest.current?.(localPoint(x, y, element.getBoundingClientRect()));
      },
    );
    const down = (event: PointerEvent): void => {
      handlers.down(touched(event));
    };
    const move = (event: PointerEvent): void => {
      handlers.move(touched(event));
    };
    const menu = (event: MouseEvent): void => {
      if (handlers.menu(touched(event))) event.preventDefault();
    };
    const listeners = [
      ["pointerdown", down],
      ["pointermove", move],
      ["pointerup", handlers.up],
      ["pointercancel", handlers.up],
      ["contextmenu", menu],
    ] as const;
    for (const [name, listener] of listeners)
      element.addEventListener(name, listener as EventListener);
    return () => {
      handlers.up();
      for (const [name, listener] of listeners) {
        element.removeEventListener(name, listener as EventListener);
      }
    };
  }, [lame, on]);
}
