import { useRef, useState } from "react";
import type { RefObject } from "react";
import { pressHold } from "./pressHold";
import type { Wait } from "./pressHold";
import { SLIDE_SIZE, nearestSpot } from "./slideLayout";
import type { Movable } from "./slideLayout";
import { useBrowserWait } from "./useBrowserWait";

/** La vibration qui dit qu'un organite est soulevé, en millisecondes : un tapotement. */
export const LIFT_BUZZ_MS = 12;

export interface Drag {
  readonly id: Movable;
  readonly dx: number;
  readonly dy: number;
}

/** Ce que le glisser lit d'un événement du pointeur. */
export interface PointerFacts {
  readonly button: number;
  readonly pointerId: number;
  readonly clientX: number;
  readonly clientY: number;
  readonly currentTarget: { readonly setPointerCapture: (pointerId: number) => void };
}

export interface DragHandlers {
  readonly onPointerDown: (event: PointerFacts) => void;
  readonly onPointerMove: (event: PointerFacts) => void;
  readonly onPointerUp: (event: PointerFacts) => void;
  readonly onPointerCancel: () => void;
  readonly onClickCapture: (event: Stoppable) => void;
  /** Le menu du navigateur (appui long, clic droit) ne s'ouvre pas sur un organite. */
  readonly onContextMenu: (event: Stoppable) => void;
}

interface Stoppable {
  readonly preventDefault: () => void;
  readonly stopPropagation: () => void;
}

interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Où tombe un point de l'écran sur la grille de la lame, en cases depuis son coin. */
export function gridPoint(
  rect: Box,
  x: number,
  y: number,
): { readonly col: number; readonly row: number } {
  return {
    col: ((x - rect.left) / rect.width) * SLIDE_SIZE,
    row: ((y - rect.top) / rect.height) * SLIDE_SIZE,
  };
}

/** Ce que le glisser fait de l'écran : il le lit et le change, sans le connaître. */
export interface DragWays {
  /** Le déplacement est ouvert (son palier), et la lame sous les yeux. */
  readonly enabled: () => boolean;
  /** Le champ de la lame, à l'écran. */
  readonly box: () => Box | undefined;
  /** Montre l'organite soulevé sous le doigt, ou le repose (`null`). */
  readonly show: (drag: Drag | null) => void;
  /** Pose l'organite sur une case. */
  readonly drop: (id: Movable, spot: number) => void;
  /** L'attente de l'appui long. */
  readonly wait: Wait;
  /** L'organite vient d'être soulevé. */
  readonly lifted: (id: Movable) => void;
  readonly keep: (id: Movable) => void;
  readonly cut: () => void;
}

export interface Dragger {
  readonly bind: (id: Movable) => DragHandlers;
  readonly swallow: () => boolean;
}

function spotAt(box: Box, x: number, y: number): number {
  const point = gridPoint(box, x, y);
  return nearestSpot(point.col, point.row);
}

export function slideDragger(ways: DragWays): Dragger {
  let grip: { id: Movable; x: number; y: number; lifted: boolean } | null = null;
  const press = pressHold(ways.wait, () => {
    if (grip === null) return;
    grip.lifted = true;
    ways.show({ id: grip.id, dx: 0, dy: 0 });
    ways.lifted(grip.id);
  });
  const end = (): void => {
    press.up();
    grip = null;
    ways.show(null);
  };
  const bind = (id: Movable): DragHandlers => ({
    onPointerDown: (event) => {
      if (!ways.enabled() || event.button !== 0) return;
      grip = { id, x: event.clientX, y: event.clientY, lifted: false };
      press.down(event.clientX, event.clientY);
      // Le doigt reste à l'organite même hors de lui. Un pointeur que le navigateur ne connaît
      // pas (un essai) ne se capture pas : le glisser marche quand même, sur l'organite.
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // rien à capturer
      }
    },
    onPointerMove: (event) => {
      if (grip?.id !== id) return;
      if (grip.lifted) ways.show({ id, dx: event.clientX - grip.x, dy: event.clientY - grip.y });
      else press.move(event.clientX, event.clientY);
    },
    onPointerUp: (event) => {
      const box = ways.box();
      if (grip?.id === id && grip.lifted && box !== undefined) {
        const spot = spotAt(box, event.clientX, event.clientY);
        if (spot === spotAt(box, grip.x, grip.y)) ways.keep(id);
        else ways.drop(id, spot);
      }
      end();
    },
    onPointerCancel: () => {
      if (grip?.id === id && grip.lifted) {
        ways.cut();
        ways.keep(id);
      }
      end();
    },
    onClickCapture: (event) => {
      if (!press.swallow()) return;
      event.preventDefault();
      event.stopPropagation();
    },
    onContextMenu: (event) => {
      event.preventDefault();
    },
  });
  return { bind, swallow: press.swallow };
}

/** Une courte vibration, sur un appareil qui en a une. */
function buzz(): void {
  if ("vibrate" in navigator) navigator.vibrate(LIFT_BUZZ_MS);
}

export interface Holding {
  readonly id: Movable;
  readonly swallow: () => boolean;
  readonly release: () => void;
}

export interface SlideDrag {
  readonly drag: Drag | null;
  readonly holding: Holding | null;
  readonly bind: Dragger["bind"];
}

export function useSlideDrag(
  field: RefObject<HTMLElement | null>,
  enabled: boolean,
  on: {
    readonly drop: (id: Movable, spot: number) => void;
    readonly lift: () => void;
    readonly cut: () => void;
  },
): SlideDrag {
  const [drag, setDrag] = useState<Drag | null>(null);
  const [held, setHeld] = useState<Movable | null>(null);
  if (!enabled && held !== null) setHeld(null);
  // Les chemins changent à chaque rendu ; le glisser en cours, lui, reste le même.
  const latest = useRef({ enabled, on });
  latest.current = { enabled, on };
  // Une attente en cours ne survit pas à la lame (règle F-16).
  const wait = useBrowserWait();
  const dragger = useRef<Dragger | null>(null);
  dragger.current ??= slideDragger({
    enabled: () => latest.current.enabled,
    box: () => field.current?.getBoundingClientRect(),
    show: setDrag,
    drop: (id, spot) => {
      latest.current.on.drop(id, spot);
    },
    wait,
    lifted: () => {
      buzz();
      latest.current.on.lift();
    },
    keep: setHeld,
    cut: () => {
      latest.current.on.cut();
    },
  });
  const { bind, swallow } = dragger.current;
  const release = (): void => {
    setHeld(null);
  };
  return {
    drag: drag ?? (held === null ? null : { id: held, dx: 0, dy: 0 }),
    holding: held === null ? null : { id: held, swallow, release },
    bind,
  };
}
