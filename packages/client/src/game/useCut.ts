/**
 * Le fil de la coupe (ADR 0143) : ce qu'elle retient sur l'appareil, le moment qu'elle met en
 * scène (une remontée, l'océan qui s'ouvre), la largeur qu'elle mesure, et son défilement vers la
 * cellule du joueur. « Réduire les animations » : le défilement va droit au but.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { deviceShelf } from "./partyMemory";
import { cutMoment, readCutMemory, saveCutMemory } from "./cutMemory";
import type { CutMemory, CutMoment, CutView } from "./cutMemory";
import { reducedMotion } from "./motion";

/** Une coupe plus large que ceci écarte ses deux colonnes (ordinateur, tablette). */
export const WIDE_CUT = 700;

export interface CutThread {
  readonly memory: CutMemory;
  readonly moment: CutMoment;
  readonly endMoment: () => void;
  readonly setView: (view: CutView) => void;
  readonly noteHeld: () => void;
}

/** La mémoire de la coupe, et le moment à jouer la première fois qu'elle se montre. */
export function useCutThread(zone: number, world: boolean, hidden: boolean): CutThread {
  const [memory, setMemory] = useState(() => readCutMemory(deviceShelf()));
  const [moment, setMoment] = useState<CutMoment>(null);
  const write = (next: CutMemory): void => {
    setMemory(next);
    saveCutMemory(deviceShelf(), next);
  };
  useEffect(() => {
    if (hidden || (memory.zone === zone && memory.world === world)) return;
    setMoment(cutMoment(memory, zone, world));
    const next = { ...memory, zone, world };
    setMemory(next);
    saveCutMemory(deviceShelf(), next);
  }, [hidden, zone, world, memory]);
  return {
    memory,
    moment,
    endMoment: () => {
      setMoment(null);
    },
    setView: (view) => {
      write({ ...memory, view });
    },
    noteHeld: () => {
      if (!memory.held) write({ ...memory, held: true });
    },
  };
}

/** La largeur de la coupe, mesurée et suivie. */
export function useCutWidth(frame: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(375);
  useLayoutEffect(() => {
    const element = frame.current;
    if (element === null) return;
    const measure = (): void => {
      setWidth(element.clientWidth);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [frame]);
  return width;
}

/** Fait défiler la coupe pour mettre ce point au milieu de l'écran. */
export function scrollCutTo(element: HTMLElement | null, y: number, smooth: boolean): void {
  if (element === null) return;
  const top = Math.max(0, y - element.clientHeight * 0.5);
  element.scrollTo({ top, behavior: smooth && !reducedMotion() ? "smooth" : "auto" });
}

/**
 * Montrée, la coupe se pose sur la cellule du joueur ; lors d'une remontée, elle part de
 * l'ancienne zone et monte jusqu'à la nouvelle, la cellule au centre.
 */
export function useCutLanding(
  frame: RefObject<HTMLElement | null>,
  hidden: boolean,
  you: number,
  from: number | null,
): void {
  const landed = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (hidden || landed.current === you) return;
    landed.current = you;
    if (from === null) {
      scrollCutTo(frame.current, you, false);
      return;
    }
    scrollCutTo(frame.current, from, false);
    scrollCutTo(frame.current, you, true);
  }, [frame, hidden, you, from]);
  // Cachée, elle se reposera sur la cellule en revenant.
  useEffect(() => {
    if (hidden) landed.current = null;
  }, [hidden]);
}
