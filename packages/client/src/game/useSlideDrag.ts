/**
 * Soulever un organite et le glisser sur la lame (ADR 0137) : un appui long le soulève (une courte
 * vibration le dit, s'il y en a une), puis il suit le doigt et s'aimante, lâché, à la case la plus
 * proche (`nearestSpot`). Un doigt qui bouge avant la fin de l'appui fait défiler la page ; un
 * doigt levé avant est un simple toucher. Le glisser n'est jamais le seul chemin (G-19) : les
 * flèches du clavier déplacent aussi l'organite.
 */
import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { browserWait, pressHold } from "./pressHold";
import type { Wait } from "./pressHold";
import { SLIDE_SIZE, nearestSpot } from "./slideLayout";
import type { Movable } from "./slideLayout";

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
}

export interface Dragger {
  readonly bind: (id: Movable) => DragHandlers;
  /** Un organite est-il soulevé ? Alors seulement, le doigt ne fait plus défiler la page. */
  readonly lifting: () => boolean;
}

/**
 * Le glisser, sans React : ce qui se passe entre le doigt posé et le doigt levé. Un organite
 * soulevé puis lâché se pose sur la case la plus proche, et le clic qui le suit n'ouvre rien.
 */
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
        const point = gridPoint(box, event.clientX, event.clientY);
        ways.drop(id, nearestSpot(point.col, point.row));
      }
      end();
    },
    onPointerCancel: end,
    onClickCapture: (event) => {
      if (!press.swallow()) return;
      event.preventDefault();
      event.stopPropagation();
    },
    onContextMenu: (event) => {
      event.preventDefault();
    },
  });
  return { bind, lifting: () => grip?.lifted === true };
}

/** Une courte vibration, sur un appareil qui en a une. */
function buzz(): void {
  if ("vibrate" in navigator) navigator.vibrate(LIFT_BUZZ_MS);
}

export function useSlideDrag(
  field: RefObject<HTMLElement | null>,
  enabled: boolean,
  onDrop: (id: Movable, spot: number) => void,
  onLift: () => void,
): { readonly drag: Drag | null } & Dragger {
  const [drag, setDrag] = useState<Drag | null>(null);
  // Les chemins changent à chaque rendu ; le glisser en cours, lui, reste le même.
  const latest = useRef({ enabled, onDrop, onLift });
  latest.current = { enabled, onDrop, onLift };
  const dragger = useRef<Dragger | null>(null);
  const stop = useRef<() => void>(() => undefined);
  dragger.current ??= slideDragger({
    enabled: () => latest.current.enabled,
    box: () => field.current?.getBoundingClientRect(),
    show: setDrag,
    drop: (id, spot) => {
      latest.current.onDrop(id, spot);
    },
    wait: (ms, then) => {
      stop.current = browserWait(ms, then);
      return stop.current;
    },
    lifted: () => {
      buzz();
      latest.current.onLift();
    },
  });
  // Une attente en cours ne survit pas à la lame (règle F-16).
  useEffect(
    () => () => {
      stop.current();
    },
    [],
  );
  return { drag, bind: dragger.current.bind, lifting: dragger.current.lifting };
}
