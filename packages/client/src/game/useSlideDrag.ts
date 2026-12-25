import { useRef, useState } from "react";
import { slid } from "./glyphName";
import { pressHold } from "./pressHold";
import type { Wait } from "./pressHold";
import type { Movable } from "./slidePlace";
import { useBrowserWait } from "./useBrowserWait";

/** La vibration qui dit qu'un organite est soulevé, en millisecondes : un tapotement. */
export const LIFT_BUZZ_MS = 12;
export const CLICK_LATE_MS = 300;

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

/** Ce que le glisser fait de l'écran : il le lit et le change, sans le connaître. */
export interface DragWays {
  /** Le déplacement est ouvert (son palier), et la lame sous les yeux. */
  readonly enabled: () => boolean;
  /** Montre l'organite soulevé sous le doigt, ou le repose (`null`). */
  readonly show: (drag: Drag | null) => void;
  readonly drop: (drag: Drag) => void;
  /** L'attente de l'appui long. */
  readonly wait: Wait;
  /** L'organite vient d'être soulevé. */
  readonly lifted: (id: Movable) => void;
  readonly keep: (id: Movable) => void;
  readonly cut: () => void;
}

export interface Dragger {
  readonly bind: (id: Movable) => DragHandlers;
  readonly regrip: (id: Movable, event: PointerFacts) => void;
  readonly swallow: () => boolean;
}

export function slideDragger(ways: DragWays): Dragger {
  let grip: { id: Movable; x: number; y: number; lifted: boolean; again: boolean } | null = null;
  let forget: (() => void) | null = null;
  const press = pressHold(ways.wait, () => {
    if (grip === null) return;
    grip.lifted = true;
    ways.show({ id: grip.id, dx: 0, dy: 0 });
    ways.lifted(grip.id);
  });
  const take = (id: Movable, event: PointerFacts, again: boolean): boolean => {
    if (!ways.enabled() || event.button !== 0) return false;
    forget?.();
    grip = { id, x: event.clientX, y: event.clientY, lifted: again, again };
    // Le doigt reste à l'organite même hors de lui. Un pointeur que le navigateur ne connaît
    // pas (un essai) ne se capture pas : le glisser marche quand même, sur l'organite.
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // rien à capturer
    }
    return true;
  };
  const end = (): void => {
    press.up();
    if (grip?.lifted === true) forget = ways.wait(CLICK_LATE_MS, press.swallow);
    grip = null;
    ways.show(null);
  };
  const bind = (id: Movable): DragHandlers => ({
    onPointerDown: (event) => {
      if (take(id, event, false)) press.down(event.clientX, event.clientY);
    },
    onPointerMove: (event) => {
      if (grip?.id !== id) return;
      if (grip.lifted) ways.show({ id, dx: event.clientX - grip.x, dy: event.clientY - grip.y });
      else press.move(event.clientX, event.clientY);
    },
    onPointerUp: (event) => {
      if (grip?.id === id && grip.lifted) {
        const { x, y } = grip;
        if (slid(x, y, event.clientX, event.clientY))
          ways.drop({ id, dx: event.clientX - x, dy: event.clientY - y });
        else ways.keep(id);
      }
      end();
    },
    onPointerCancel: () => {
      if (grip?.id === id && grip.lifted) {
        if (!grip.again) ways.cut();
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
  const regrip = (id: Movable, event: PointerFacts): void => {
    take(id, event, true);
  };
  return { bind, regrip, swallow: press.swallow };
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
  readonly regrip: Dragger["regrip"];
}

export function useSlideDrag(
  enabled: boolean,
  on: {
    readonly drop: (drag: Drag) => void;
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
    show: setDrag,
    drop: (at) => {
      latest.current.on.drop(at);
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
  const { bind, regrip, swallow } = dragger.current;
  const release = (): void => {
    setHeld(null);
  };
  return {
    drag: drag ?? (held === null ? null : { id: held, dx: 0, dy: 0 }),
    holding: held === null ? null : { id: held, swallow, release },
    bind,
    regrip,
  };
}
