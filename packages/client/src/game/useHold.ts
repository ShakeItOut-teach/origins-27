/**
 * L'appui long d'un bouton (ADR 0150) : le noyau qui ouvre son menu. Le doigt gardé sur place
 * l'ouvre ; le clic droit et la touche Menu du clavier (ou Maj+F10) l'ouvrent aussi, sans
 * attendre : le menu n'est jamais derrière le seul appui long (G-19). Un toucher court garde son
 * effet ; le clic qui suit un appui long, lui, n'ouvre rien.
 */
import { useRef } from "react";
import { pressHold } from "./pressHold";
import type { PressHold } from "./pressHold";
import { useBrowserWait } from "./useBrowserWait";

/** Ce que l'appui long lit d'un événement. */
interface Pointed {
  readonly button: number;
  readonly clientX: number;
  readonly clientY: number;
  readonly currentTarget: HTMLElement;
}

interface Stoppable {
  readonly currentTarget: HTMLElement;
  readonly preventDefault: () => void;
  readonly stopPropagation: () => void;
}

export interface HoldHandlers {
  readonly onPointerDown: (event: Pointed) => void;
  readonly onPointerMove: (event: Pointed) => void;
  readonly onPointerUp: () => void;
  readonly onPointerCancel: () => void;
  readonly onPointerLeave: () => void;
  readonly onClickCapture: (event: Stoppable) => void;
  readonly onContextMenu: (event: Stoppable) => void;
}

/**
 * Les gestes d'un bouton qui s'ouvre d'un appui long, sans React : `open` reçoit le bouton, pour
 * poser le menu sous lui et lui rendre le focus.
 */
export function holdHandlers(
  start: (onHold: () => void) => PressHold,
  open: (trigger: HTMLElement) => void,
): HoldHandlers {
  let trigger: HTMLElement | null = null;
  const press = start(() => {
    if (trigger !== null) open(trigger);
  });
  return {
    onPointerDown: (event) => {
      // Un autre bouton (le clic droit, avant son menu contextuel) efface l'appui d'avant.
      if (event.button !== 0) {
        press.up();
        return;
      }
      trigger = event.currentTarget;
      press.down(event.clientX, event.clientY);
    },
    onPointerMove: (event) => {
      press.move(event.clientX, event.clientY);
    },
    onPointerUp: press.up,
    onPointerCancel: press.up,
    onPointerLeave: press.up,
    onClickCapture: (event) => {
      if (!press.swallow()) return;
      event.preventDefault();
      event.stopPropagation();
    },
    // Le clic droit, la touche Menu, et l'appui long d'Android : le menu du jeu, pas celui du
    // navigateur. Android l'envoie aussi après l'appui long qui a déjà ouvert : une seule fois.
    onContextMenu: (event) => {
      event.preventDefault();
      if (press.menu()) return;
      open(event.currentTarget);
    },
  };
}

/** Les gestes de l'appui long ; `null` quand il n'ouvre rien (le bouton reste un bouton). */
export function useHold(open: ((trigger: HTMLElement) => void) | null): HoldHandlers | null {
  const latest = useRef(open);
  latest.current = open;
  // Une attente en cours ne survit pas au bouton (règle F-16).
  const wait = useBrowserWait();
  const handlers = useRef<HoldHandlers | null>(null);
  handlers.current ??= holdHandlers(
    (onHold) => pressHold(wait, onHold),
    (trigger) => {
      latest.current?.(trigger);
    },
  );
  return open === null ? null : handlers.current;
}
