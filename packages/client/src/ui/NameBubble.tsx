import { useEffect, useRef, useState } from "react";
import type { MouseEvent, PointerEvent, ReactNode } from "react";
import { bubbleBelow, bubbleCenter, NAME_STAY_MS } from "../game/glyphName";
import { noteGesture } from "../game/gestures";
import { pressHold } from "../game/pressHold";
import type { PressHold } from "../game/pressHold";
import { useBrowserWait } from "../game/useBrowserWait";
import "./NameBubble.css";

interface Shown {
  readonly name: string;
  readonly center: number;
  /** Le haut de la bulle s'il est dessous, son bas s'il est au-dessus. */
  readonly at: number;
  readonly below: boolean;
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
 * du bouton (dessous pour un bouton du haut de l'écran), au lieu d'ouvrir. Compté comme geste (C-17) : on saura si les icônes se
 * comprennent seules. La bulle ne dit rien aux lecteurs d'écran, qui lisent déjà l'étiquette.
 */
export function useNameBubble(): {
  readonly bind: (name: string) => NameHandlers;
  readonly bubble: ReactNode;
} {
  const [shown, setShown] = useState<Shown | null>(null);
  /** Le bouton gardé : son nom et sa boîte, notés quand le doigt se pose. */
  const pressed = useRef<{ readonly name: string; readonly box: DOMRect } | null>(null);
  const hide = useRef(0);
  // Le même appui long que la lame (pressHold) ; l'attente ne survit pas au composant (F-16).
  const wait = useBrowserWait();
  const press = useRef<PressHold | null>(null);
  press.current ??= pressHold(wait, () => {
    const at = pressed.current;
    if (at === null) return;
    window.clearTimeout(hide.current);
    const below = bubbleBelow(at.box.top);
    setShown({
      name: at.name,
      center: at.box.left + at.box.width / 2,
      at: below ? at.box.bottom : at.box.top,
      below,
    });
    noteGesture("glyphName");
  });
  const hold = press.current;
  useEffect(
    () => () => {
      window.clearTimeout(hide.current);
    },
    [],
  );
  const release = (): void => {
    hold.up();
    window.clearTimeout(hide.current);
    hide.current = window.setTimeout(() => {
      setShown(null);
    }, NAME_STAY_MS);
  };
  const bind = (name: string): NameHandlers => ({
    onPointerDown: (event) => {
      pressed.current = { name, box: event.currentTarget.getBoundingClientRect() };
      hold.down(event.clientX, event.clientY);
    },
    onPointerMove: (event) => {
      hold.move(event.clientX, event.clientY);
    },
    onPointerUp: release,
    onPointerLeave: release,
    onPointerCancel: release,
    onClickCapture: (event) => {
      if (!hold.swallow()) return;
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
      className={`name-bubble${shown.below ? " is-below" : ""}`}
      aria-hidden="true"
      data-testid="name-bubble"
      style={{ left: `${String(left)}px`, top: `${String(shown.at)}px` }}
    >
      {shown.name}
    </span>
  );
}
