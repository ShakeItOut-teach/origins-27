/**
 * La vue de la coupe (ADR 0143) : sa taille à l'écran, où elle en est de son défilement, et son
 * zoom. Un doigt fait défiler (le navigateur), deux doigts écartés ou la molette avec Ctrl
 * agrandissent, autour du point visé ; les boutons et les touches + et − font de même au centre.
 * « Réduire les animations » : le défilement va droit au but.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { Point } from "./cutLayout";
import { anchoredScroll, zoomBy } from "./cutZoom";
import { reducedMotion } from "./motion";

export interface CutView {
  readonly width: number;
  readonly height: number;
  readonly left: number;
  readonly top: number;
}

/** Une coupe plus large que ceci s'ouvre un peu plus près (ordinateur, tablette). */
export const WIDE_CUT = 700;

/** La taille et le défilement de la coupe, suivis à chaque image. */
export function useCutViewport(frame: RefObject<HTMLElement | null>): CutView {
  const [view, setView] = useState<CutView>({ width: 375, height: 600, left: 0, top: 0 });
  useLayoutEffect(() => {
    const element = frame.current;
    if (element === null) return;
    let asked = 0;
    const read = (): void => {
      asked = 0;
      setView({
        width: element.clientWidth,
        height: element.clientHeight,
        left: element.scrollLeft,
        top: element.scrollTop,
      });
    };
    const soon = (): void => {
      if (asked === 0) asked = requestAnimationFrame(read);
    };
    read();
    const observer = new ResizeObserver(soon);
    observer.observe(element);
    element.addEventListener("scroll", soon, { passive: true });
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", soon);
      cancelAnimationFrame(asked);
    };
  }, [frame]);
  return view;
}

/** Fait défiler la coupe pour mettre ce point au milieu de l'écran. */
export function centerCut(element: HTMLElement | null, point: Point, smooth: boolean): void {
  if (element === null) return;
  element.scrollTo({
    left: Math.max(0, point.x - element.clientWidth * 0.5),
    top: Math.max(0, point.y - element.clientHeight * 0.5),
    behavior: smooth && !reducedMotion() ? "smooth" : "auto",
  });
}

export interface CutZoom {
  readonly k: number;
  /** Agrandir (> 1) ou réduire (< 1), autour d'un point de l'écran ; au centre sans point. */
  readonly zoom: (factor: number, at?: Point) => void;
}

interface Anchor {
  readonly at: Point;
  readonly before: number;
  readonly left: number;
  readonly top: number;
}

/** Le zoom, en points par case, et le point de la coupe qui reste sous le doigt. */
export function useCutZoom(
  frame: RefObject<HTMLElement | null>,
  start: number,
  floor: number,
): CutZoom {
  const [k, setK] = useState(start);
  const anchor = useRef<Anchor | null>(null);
  const zoom = useCallback(
    (factor: number, at?: Point) => {
      const element = frame.current;
      setK((before) => {
        const after = zoomBy(before, factor, floor);
        if (element !== null && after !== before) {
          const middle = { x: element.clientWidth / 2, y: element.clientHeight / 2 };
          const where = at ?? middle;
          anchor.current = { at: where, before, left: element.scrollLeft, top: element.scrollTop };
        }
        return after;
      });
    },
    [frame, floor],
  );
  useLayoutEffect(() => {
    const element = frame.current;
    const held = anchor.current;
    if (element === null || held === null) return;
    anchor.current = null;
    element.scrollLeft = anchoredScroll(held.left, held.at.x, held.before, k);
    element.scrollTop = anchoredScroll(held.top, held.at.y, held.before, k);
  }, [frame, k]);
  usePinch(frame, zoom);
  return { k, zoom };
}

/** Deux doigts écartés, ou la molette avec Ctrl (le pincement d'un pavé tactile). */
function usePinch(frame: RefObject<HTMLElement | null>, zoom: CutZoom["zoom"]): void {
  useEffect(() => {
    const element = frame.current;
    if (element === null) return;
    let gap = 0;
    const local = (x: number, y: number): Point => {
      const box = element.getBoundingClientRect();
      return { x: x - box.left, y: y - box.top };
    };
    const spread = (touches: TouchList): { gap: number; at: Point } | null => {
      const [a, b] = [touches[0], touches[1]];
      if (a === undefined || b === undefined) return null;
      const at = local((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
      return { gap: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), at };
    };
    const onTouch = (event: TouchEvent): void => {
      const now = spread(event.touches);
      if (now === null) {
        gap = 0;
        return;
      }
      event.preventDefault();
      if (gap > 0 && now.gap > 0) zoom(now.gap / gap, now.at);
      gap = now.gap;
    };
    const onWheel = (event: WheelEvent): void => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      zoom(event.deltaY > 0 ? 1 / 1.15 : 1.15, local(event.clientX, event.clientY));
    };
    element.addEventListener("touchstart", onTouch, { passive: false });
    element.addEventListener("touchmove", onTouch, { passive: false });
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      element.removeEventListener("touchstart", onTouch);
      element.removeEventListener("touchmove", onTouch);
      element.removeEventListener("wheel", onWheel);
    };
  }, [frame, zoom]);
}

/**
 * Montrée, la coupe se pose sur la cellule du joueur ; lors d'une remontée, elle part de
 * l'ancienne zone et monte jusqu'à la nouvelle, la cellule au centre.
 */
export function useCutLanding(
  frame: RefObject<HTMLElement | null>,
  hidden: boolean,
  you: Point,
  from: Point | null,
  /** Ce qui fait se reposer la coupe : votre zone et votre case, pas le zoom. */
  key: string,
): void {
  const landed = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (hidden || landed.current === key) return;
    landed.current = key;
    if (from === null) {
      centerCut(frame.current, you, false);
      return;
    }
    centerCut(frame.current, from, false);
    centerCut(frame.current, you, true);
  }, [frame, hidden, key, you, from]);
  // Cachée, elle se reposera sur la cellule en revenant.
  useEffect(() => {
    if (hidden) landed.current = null;
  }, [hidden]);
}
