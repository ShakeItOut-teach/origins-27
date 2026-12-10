import { useEffect, useRef, useState } from "react";
import type { MouseEvent, PointerEvent, ReactNode } from "react";
import { bubbleCenter, NAME_PRESS_MS, NAME_STAY_MS, slid } from "../game/glyphName";
import { noteGesture } from "../game/gestures";
import "./NameBubble.css";

interface Shown {
  readonly name: string;
  readonly center: number;
  readonly top: number;
}

/** Ce qu'un bouton à icône reçoit pour montrer son nom quand on garde le doigt dessus. */
export interface NameHandlers {
  readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerUp: () => void;
  readonly onPointerLeave: () => void;
  readonly onPointerCancel: () => void;
  readonly onClickCapture: (event: MouseEvent<HTMLElement>) => void;
  readonly onContextMenu: (event: MouseEvent<HTMLElement>) => void;
}

/**
 * Le nom d'une icône sans texte (ADR 0089) : un appui long le montre dans une bulle, au-dessus
 * du bouton, au lieu d'ouvrir. Compté comme geste (C-17) : on saura si les icônes se
 * comprennent seules. La bulle ne dit rien aux lecteurs d'écran, qui lisent déjà l'étiquette.
 */
export function useNameBubble(): {
  readonly bind: (name: string) => NameHandlers;
  readonly bubble: ReactNode;
} {
  const [shown, setShown] = useState<Shown | null>(null);
  const press = useRef<{ timer: number; x: number; y: number } | null>(null);
  const held = useRef(false);
  const hide = useRef(0);
  useEffect(
    () => () => {
      window.clearTimeout(press.current?.timer);
      window.clearTimeout(hide.current);
    },
    [],
  );
  const release = (): void => {
    window.clearTimeout(press.current?.timer);
    press.current = null;
    window.clearTimeout(hide.current);
    hide.current = window.setTimeout(() => {
      setShown(null);
    }, NAME_STAY_MS);
  };
  const bind = (name: string): NameHandlers => ({
    onPointerDown: (event) => {
      held.current = false;
      const box = event.currentTarget.getBoundingClientRect();
      const timer = window.setTimeout(() => {
        held.current = true;
        window.clearTimeout(hide.current);
        setShown({ name, center: box.left + box.width / 2, top: box.top });
        noteGesture("glyphName");
      }, NAME_PRESS_MS);
      press.current = { timer, x: event.clientX, y: event.clientY };
    },
    onPointerMove: (event) => {
      const at = press.current;
      if (at !== null && slid(at.x, at.y, event.clientX, event.clientY)) release();
    },
    onPointerUp: release,
    onPointerLeave: release,
    onPointerCancel: release,
    onClickCapture: (event) => {
      if (!held.current) return;
      held.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
    onContextMenu: (event) => {
      event.preventDefault();
    },
  });
  return { bind, bubble: shown === null ? null : <Bubble shown={shown} /> };
}

function Bubble({ shown }: { readonly shown: Shown }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [left, setLeft] = useState(shown.center);
  useEffect(() => {
    const width = ref.current?.offsetWidth ?? 0;
    setLeft(bubbleCenter(shown.center, width, window.innerWidth));
  }, [shown]);
  return (
    <span
      ref={ref}
      className="name-bubble"
      aria-hidden="true"
      data-testid="name-bubble"
      style={{ left: `${String(left)}px`, top: `${String(shown.top)}px` }}
    >
      {shown.name}
    </span>
  );
}
