/**
 * Glisser un organite sur la lame, en mode Arranger (ADR 0134). Le doigt lâché s'aimante à la case
 * la plus proche (`nearestSpot`) ; un doigt qui n'a presque pas bougé est un simple toucher. Le
 * glisser n'est jamais le seul chemin (G-19) : toucher un organite puis une place libre fait la
 * même chose, et les flèches du clavier aussi.
 */
import { useRef, useState } from "react";
import type { PointerEvent, RefObject } from "react";
import { SLIDE_SIZE, nearestSpot } from "./slideLayout";
import type { Movable } from "./slideLayout";

/** Sous ce chemin, en pixels, le doigt n'a pas glissé : c'est un toucher. */
export const DRAG_SLOP = 6;

export interface Drag {
  readonly id: Movable;
  readonly dx: number;
  readonly dy: number;
}

export interface DragHandlers {
  readonly onPointerDown: (event: PointerEvent<HTMLButtonElement>) => void;
  readonly onPointerMove: (event: PointerEvent<HTMLButtonElement>) => void;
  readonly onPointerUp: (event: PointerEvent<HTMLButtonElement>) => void;
  readonly onPointerCancel: () => void;
  readonly onClickCapture: (event: {
    preventDefault: () => void;
    stopPropagation: () => void;
  }) => void;
}

/** Où tombe un point de l'écran sur la grille de la lame, en cases depuis son coin. */
export function gridPoint(
  rect: {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
  },
  x: number,
  y: number,
): { readonly col: number; readonly row: number } {
  return {
    col: ((x - rect.left) / rect.width) * SLIDE_SIZE,
    row: ((y - rect.top) / rect.height) * SLIDE_SIZE,
  };
}

export function useSlideDrag(
  field: RefObject<HTMLElement | null>,
  enabled: boolean,
  onDrop: (id: Movable, spot: number) => void,
): { readonly drag: Drag | null; readonly bind: (id: Movable) => DragHandlers } {
  const [drag, setDrag] = useState<Drag | null>(null);
  const start = useRef<{ id: Movable; x: number; y: number; moved: boolean } | null>(null);
  /** Le clic qui suit un glisser ne choisit rien : le glisser a déjà posé l'organite. */
  const swallow = useRef(false);
  const end = (): void => {
    start.current = null;
    setDrag(null);
  };
  const bind = (id: Movable): DragHandlers => ({
    onPointerDown: (event) => {
      if (!enabled || event.button !== 0) return;
      start.current = { id, x: event.clientX, y: event.clientY, moved: false };
      // Le doigt reste à l'organite même hors de lui. Un pointeur que le navigateur ne connaît
      // pas (un essai) ne se capture pas : le glisser marche quand même, sur l'organite.
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // rien à capturer
      }
    },
    onPointerMove: (event) => {
      const from = start.current;
      if (from?.id !== id) return;
      const dx = event.clientX - from.x;
      const dy = event.clientY - from.y;
      if (!from.moved && Math.hypot(dx, dy) < DRAG_SLOP) return;
      from.moved = true;
      setDrag({ id, dx, dy });
    },
    onPointerUp: (event) => {
      const from = start.current;
      const box = field.current?.getBoundingClientRect();
      if (from?.id === id && from.moved && box !== undefined) {
        const point = gridPoint(box, event.clientX, event.clientY);
        swallow.current = true;
        onDrop(id, nearestSpot(point.col, point.row));
      }
      end();
    },
    onPointerCancel: end,
    onClickCapture: (event) => {
      if (!swallow.current) return;
      swallow.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  });
  return { drag, bind };
}
