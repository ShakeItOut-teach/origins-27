import { useEffect, useEffectEvent, useState } from "react";
import { screenBusy } from "./screenBusy";
import { tokenMs } from "./tokens";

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
