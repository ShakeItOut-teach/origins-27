/**
 * Une fenêtre est-elle déjà ouverte (G-18) ? Ce qui arrive pendant ce temps attend son tour. On
 * le lit à l'écran, comme les repères des tutos (`tutorialMarks.ts`) : toute fenêtre et toute
 * fiche passent par `ui/Dialog.tsx`, posé sur un voile (`.veil`, l'ouverture d'un coffre aussi) ;
 * les bandeaux d'une chasse, d'une perte, d'une attaque du léviathan… sont des `.loss` ; la
 * carte « À savoir » d'un tuto porte `data-tuto-know`. Une fenêtre ajoutée plus tard est vue
 * sans rien changer ici, tant qu'elle passe par ces composants.
 */
import { useEffect, useEffectEvent, useState } from "react";
import { tokenMs } from "./tokens";

const SHEET = ".veil";
const KNOW = "[data-tuto-know]";

/** Ce qui, à l'écran, est une fenêtre, une fiche ou un bandeau à lire. */
export const WINDOW_SELECTOR = `${SHEET}, .loss, ${KNOW}`;

export function pageCovered(page: Pick<Document, "querySelector" | "hidden">): boolean {
  return page.hidden || panelOpen(page) || page.querySelector(`${KNOW}, .strike`) !== null;
}

export function screenBusy(root: Pick<ParentNode, "querySelector">): boolean {
  return panelOpen(root) || root.querySelector(WINDOW_SELECTOR) !== null;
}

const PANEL_SELECTOR = `${SHEET}, [role="dialog"], [role="alertdialog"], [role="menu"], [data-sheet-wait]`;

export function panelOpen(root: Pick<ParentNode, "querySelector">): boolean {
  return root.querySelector(PANEL_SELECTOR) !== null;
}

const FRONTS = ["[data-front]", '[aria-modal="true"], .passage-page'] as const;

export function frontWindow(root: Pick<ParentNode, "querySelectorAll">): Element | null {
  const [front, usual] = FRONTS.map((selector) => [...root.querySelectorAll(selector)].at(-1));
  return front ?? usual ?? null;
}

/**
 * Suivi tant que `watching` : vrai tant qu'une fenêtre est ouverte. Sans suivi, on la suppose
 * ouverte : rien ne passe devant avant d'avoir regardé.
 */
export function useScreenBusy(watching: boolean): boolean {
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    if (!watching) {
      setBusy(true);
      return;
    }
    const look = (): void => {
      setBusy(screenBusy(document));
    };
    look();
    const watch = new MutationObserver(look);
    watch.observe(document.body, { childList: true, subtree: true });
    return () => {
      watch.disconnect();
    };
  }, [watching]);
  return busy;
}

/** Où en est une annonce : rien, due (elle attend son tour), montrée. */
export type AnnouncePhase = "idle" | "due" | "shown";

/** Une annonce due passe à « montrée » dès que l'écran est libre ; sinon elle ne bouge pas. */
export function nextPhase(phase: AnnouncePhase, busy: boolean): AnnouncePhase {
  return phase === "due" && !busy ? "shown" : phase;
}

export function useAnnounce(
  first: AnnouncePhase,
  isHeld = false,
): readonly [AnnouncePhase, (phase: AnnouncePhase) => void] {
  const [phase, setPhase] = useState<AnnouncePhase>(first);
  const busy = useScreenBusy(phase === "due" && !isHeld);
  useEffect(() => {
    setPhase((now) => nextPhase(now, busy || isHeld));
  }, [busy, isHeld, phase]);
  return [phase, setPhase];
}

const ENGAGED = '.strike, [data-draft], [aria-expanded="true"]:not([hidden] *)';
const TYPING = "input, textarea, select, [contenteditable]";

type Page = Pick<Document, "hidden" | "querySelector"> & {
  readonly activeElement: { readonly matches: (selector: string) => boolean } | null;
};

export interface Occupied {
  readonly touching: boolean;
  readonly guided: boolean;
  readonly arriving: boolean;
  readonly news: boolean;
}

export function calmMoment(page: Page, occupied: Occupied): boolean {
  if (page.hidden || Object.values(occupied).includes(true)) return false;
  if (screenBusy(page)) return false;
  return page.querySelector(ENGAGED) === null && page.activeElement?.matches(TYPING) !== true;
}

const HAND_EVENTS = [
  "pointerdown",
  "pointermove",
  "pointerup",
  "pointercancel",
  "touchstart",
  "touchmove",
  "touchend",
  "touchcancel",
  "keydown",
  "wheel",
  "scroll",
  "popstate",
] as const;

export interface Hand {
  readonly touching: () => boolean;
  readonly onMove: (listener: () => void) => () => void;
  readonly stop: () => void;
}

export function watchHand(target: EventTarget): Hand {
  const pointers = new Set<number>();
  const listeners = new Set<() => void>();
  let fingers = 0;
  const pointer = (event: PointerEvent): void => {
    if (event.type === "pointerdown") pointers.add(event.pointerId);
    else if (event.type !== "pointermove" || event.buttons === 0) pointers.delete(event.pointerId);
    if (event.type === "pointerup" && pointers.size === 0) fingers = 0;
  };
  const heard = (event: Event): void => {
    if ("touches" in event) fingers = (event as TouchEvent).touches.length;
    if ("pointerId" in event) pointer(event as PointerEvent);
    for (const listener of listeners) listener();
  };
  const how = { capture: true, passive: true };
  for (const name of HAND_EVENTS) target.addEventListener(name, heard, how);
  return {
    touching: () => pointers.size > 0 || fingers > 0,
    onMove: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    stop: () => {
      for (const name of HAND_EVENTS) target.removeEventListener(name, heard, how);
    },
  };
}

export function waitCalm(
  hand: Pick<Hand, "onMove">,
  rest: number,
  isCalm: () => boolean,
  arrive: () => void,
): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const again = (): void => {
    clearTimeout(timer);
    timer = setTimeout(look, rest);
  };
  const look = (): void => {
    if (isCalm()) arrive();
    else again();
  };
  const forget = hand.onMove(again);
  again();
  return () => {
    clearTimeout(timer);
    forget();
  };
}

export function useCalmMoment(
  waiting: boolean,
  occupied: Omit<Occupied, "touching">,
  arrive: () => void,
): void {
  const [hand, setHand] = useState<Hand | null>(null);
  useEffect(() => {
    const watched = watchHand(window);
    setHand(watched);
    return watched.stop;
  }, []);
  const isCalm = useEffectEvent((of: Hand) =>
    calmMoment(document, { ...occupied, touching: of.touching() }),
  );
  const go = useEffectEvent(arrive);
  useEffect(() => {
    if (!waiting || hand === null) return undefined;
    return waitCalm(
      hand,
      tokenMs("--dur-read"),
      () => isCalm(hand),
      () => {
        go();
      },
    );
  }, [waiting, hand]);
}
