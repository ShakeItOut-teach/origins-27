import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import type { Gesture } from "@o27/data";
import { noteGesture } from "./gestures";
import { useBackKey } from "./useBackKey";

/** Ce que la légende lit d'une touche. */
export interface LegendKey {
  readonly key: string;
  readonly stopPropagation: () => void;
  readonly preventDefault: () => void;
}

export interface LegendWays {
  readonly open: boolean;
  readonly setOpen: (open: boolean) => void;
  /** Rend le focus au « ? ». */
  readonly focusButton: () => void;
  /** Compte un geste (C-17). */
  readonly note: (gesture: Gesture) => void;
  readonly gesture?: Gesture | undefined;
}

/**
 * Les gestes de la légende, sans React : Échap la ferme, s'arrête là (la fenêtre autour reste
 * ouverte) et rend le focus au « ? » ; le « ? » l'ouvre ou la ferme, et seule l'ouverture compte
 * son geste.
 */
export function legendHandlers(ways: LegendWays): {
  readonly onKeyDown: (event: LegendKey) => void;
  readonly toggle: () => void;
  readonly close: () => void;
} {
  const close = (): void => {
    ways.setOpen(false);
    ways.focusButton();
  };
  return {
    close,
    onKeyDown: (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      event.preventDefault();
      close();
    },
    toggle: () => {
      if (!ways.open && ways.gesture !== undefined) ways.note(ways.gesture);
      ways.setOpen(!ways.open);
    },
  };
}

/**
 * La légende d'un écran de rapports (ADR 0146, G-60), et celle de la carte (ADR 0143) : un petit
 * « ? » discret l'ouvre sur place, sans fenêtre de plus (G-18). Échap la referme et rend le focus
 * au « ? », sans fermer la fenêtre qui la porte ; le focus ne quitte jamais l'écran (F-12).
 * `gesture`, obligatoire : le geste compté à chaque ouverture (C-17) ; un « ? » muet ne compile
 * pas. La logique est dans `legendHandlers`.
 */
export function useLegend(
  gesture: Gesture,
  subject?: string,
): {
  readonly open: boolean;
  readonly toggle: () => void;
  readonly id: string;
  readonly button: RefObject<HTMLButtonElement | null>;
  readonly panel: RefObject<HTMLDivElement | null>;
} {
  const [open, setOpen] = useState(false);
  const [about, setAbout] = useState(subject);
  if (about !== subject) {
    setAbout(subject);
    setOpen(false);
  }
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const handlers = useMemo(
    () =>
      legendHandlers({
        open,
        setOpen,
        focusButton: () => {
          button.current?.focus();
        },
        note: noteGesture,
        gesture,
      }),
    [open, gesture],
  );
  useEffect(() => {
    if (!open) return;
    const { onKeyDown } = handlers;
    const targets: HTMLElement[] = [button.current, panel.current].filter(
      (found): found is HTMLButtonElement | HTMLDivElement => found !== null,
    );
    for (const target of targets) target.addEventListener("keydown", onKeyDown);
    return () => {
      for (const target of targets) target.removeEventListener("keydown", onKeyDown);
    };
  }, [open, handlers]);
  useBackKey(handlers.close, Number(open));
  return {
    open,
    toggle: handlers.toggle,
    id,
    button,
    panel,
  };
}
