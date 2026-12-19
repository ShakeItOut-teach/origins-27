/**
 * Glisser un organite sur la lame, en mode Arranger (ADR 0134). Le doigt lâché s'aimante à la case
 * la plus proche (`nearestSpot`) ; un doigt qui n'a presque pas bougé est un simple toucher. Le
 * glisser n'est jamais le seul chemin (G-19) : toucher un organite puis une place libre fait la
 * même chose, et les flèches du clavier aussi.
 */
import { useRef, useState } from "react";
import type { RefObject } from "react";
import { SLIDE_SIZE, nearestSpot } from "./slideLayout";
import type { Movable } from "./slideLayout";

/** Sous ce chemin, en pixels, le doigt n'a pas glissé : c'est un toucher. */
export const DRAG_SLOP = 6;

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
  readonly onClickCapture: (event: {
    preventDefault: () => void;
    stopPropagation: () => void;
  }) => void;
}

export interface Box {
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
  /** Le mode Arranger est ouvert. */
  readonly enabled: () => boolean;
  /** Le champ de la lame, à l'écran. */
  readonly box: () => Box | undefined;
  /** Montre l'organite sous le doigt, ou le repose (`null`). */
  readonly show: (drag: Drag | null) => void;
  /** Pose l'organite sur une case. */
  readonly drop: (id: Movable, spot: number) => void;
}

/**
 * Le glisser, sans React : ce qui se passe entre le doigt posé et le doigt levé. Un doigt qui
 * glisse de moins de `DRAG_SLOP` pixels reste un toucher ; un glisser lâché pose l'organite sur la
 * case la plus proche, et le clic qui le suit ne choisit rien.
 */
export function slideDragger(ways: DragWays): { readonly bind: (id: Movable) => DragHandlers } {
  let start: { id: Movable; x: number; y: number; moved: boolean } | null = null;
  let swallow = false;
  const end = (): void => {
    start = null;
    ways.show(null);
  };
  const bind = (id: Movable): DragHandlers => ({
    onPointerDown: (event) => {
      if (!ways.enabled() || event.button !== 0) return;
      start = { id, x: event.clientX, y: event.clientY, moved: false };
      // Le doigt reste à l'organite même hors de lui. Un pointeur que le navigateur ne connaît
      // pas (un essai) ne se capture pas : le glisser marche quand même, sur l'organite.
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // rien à capturer
      }
    },
    onPointerMove: (event) => {
      if (start?.id !== id) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (!start.moved && Math.hypot(dx, dy) < DRAG_SLOP) return;
      start.moved = true;
      ways.show({ id, dx, dy });
    },
    onPointerUp: (event) => {
      const box = ways.box();
      if (start?.id === id && start.moved && box !== undefined) {
        const point = gridPoint(box, event.clientX, event.clientY);
        swallow = true;
        ways.drop(id, nearestSpot(point.col, point.row));
      }
      end();
    },
    onPointerCancel: end,
    onClickCapture: (event) => {
      if (!swallow) return;
      swallow = false;
      event.preventDefault();
      event.stopPropagation();
    },
  });
  return { bind };
}

export function useSlideDrag(
  field: RefObject<HTMLElement | null>,
  enabled: boolean,
  onDrop: (id: Movable, spot: number) => void,
): { readonly drag: Drag | null; readonly bind: (id: Movable) => DragHandlers } {
  const [drag, setDrag] = useState<Drag | null>(null);
  // Les chemins changent à chaque rendu ; le glisser en cours, lui, reste le même.
  const latest = useRef({ enabled, onDrop });
  latest.current = { enabled, onDrop };
  const dragger = useRef<ReturnType<typeof slideDragger> | null>(null);
  dragger.current ??= slideDragger({
    enabled: () => latest.current.enabled,
    box: () => field.current?.getBoundingClientRect(),
    show: setDrag,
    drop: (id, spot) => {
      latest.current.onDrop(id, spot);
    },
  });
  return { drag, bind: dragger.current.bind };
}
