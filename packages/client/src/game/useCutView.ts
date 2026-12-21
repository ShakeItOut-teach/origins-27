/**
 * La vue de la coupe (ADR 0143) : sa taille à l'écran, où elle en est de son défilement, et son
 * zoom. Un doigt fait défiler (le navigateur), deux doigts écartés ou la molette avec Ctrl
 * agrandissent, autour du point visé ; les boutons et les touches + et − font de même au centre.
 * « Réduire les animations » : le défilement va droit au but.
 * Les crochets reçoivent l'élément de la coupe lui-même, gardé dans un état : quand la coupe revient
 * (après le tableau), ils se rebranchent sur le nouvel élément.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ScreenPoint } from "./cutLayout";
import { anchoredScroll, pinchFactor, wheelZoomFactor, zoomBy } from "./cutZoom";
import { reducedMotion } from "./motion";

/** La taille de la coupe à l'écran. */
export interface CutSize {
  readonly width: number;
  readonly height: number;
}

/** Où en est le défilement de la coupe, en points. */
export interface CutScroll {
  readonly left: number;
  readonly top: number;
}

/** Une coupe plus large que ceci s'ouvre un peu plus près (ordinateur, tablette). */
export const WIDE_CUT = 700;

/** La taille de la coupe, et si elle a déjà été mesurée montrée. */
export interface CutViewport extends CutSize {
  /** Faux tant que la coupe n'a jamais été mesurée montrée : rien ne s'y pose encore. */
  readonly measured: boolean;
}

const UNMEASURED: CutViewport = { width: 375, height: 600, measured: false };

/**
 * La taille lue. Cachée (`display: none`), la coupe se lit 0 × 0 : elle garde alors sa dernière
 * taille, pour que son zoom de départ ne change pas pendant qu'on regarde ailleurs (T1-45).
 */
export function nextViewport(before: CutViewport, width: number, height: number): CutViewport {
  if (width === 0 || height === 0) return before;
  if (before.measured && before.width === width && before.height === height) return before;
  return { width, height, measured: true };
}

/**
 * La taille de la coupe, suivie quand elle change. Le défilement n'y est pas : la coupe entière
 * ne refait pas son rendu à chaque image d'un défilement (F-16), seules la règle et les
 * graduations le lisent (`useCutScroll`).
 */
export function useCutViewport(element: HTMLElement | null): CutViewport {
  const [size, setSize] = useState<CutViewport>(UNMEASURED);
  useLayoutEffect(() => {
    if (element === null) return;
    let asked = 0;
    const read = (): void => {
      asked = 0;
      const width = element.clientWidth;
      const height = element.clientHeight;
      setSize((before) => nextViewport(before, width, height));
    };
    read();
    const observer = new ResizeObserver(() => {
      if (asked === 0) asked = requestAnimationFrame(read);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(asked);
    };
  }, [element]);
  return size;
}

/** Le défilement de la coupe, une fois par image au plus : pour la règle et les graduations. */
export function useCutScroll(element: HTMLElement | null): CutScroll {
  const [scroll, setScroll] = useState<CutScroll>({ left: 0, top: 0 });
  useLayoutEffect(() => {
    if (element === null) return;
    let asked = 0;
    const read = (): void => {
      asked = 0;
      setScroll({ left: element.scrollLeft, top: element.scrollTop });
    };
    const soon = (): void => {
      if (asked === 0) asked = requestAnimationFrame(read);
    };
    read();
    element.addEventListener("scroll", soon, { passive: true });
    return () => {
      element.removeEventListener("scroll", soon);
      cancelAnimationFrame(asked);
    };
  }, [element]);
  return scroll;
}

/** Fait défiler la coupe pour mettre ce point au milieu de l'écran. */
export function centerCut(element: HTMLElement | null, point: ScreenPoint, smooth: boolean): void {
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
  readonly zoom: (factor: number, at?: ScreenPoint) => void;
}

interface Anchor {
  readonly at: ScreenPoint;
  readonly before: number;
  readonly left: number;
  readonly top: number;
}

/** Le milieu de l'écran, à garder en place quand le zoom change sans doigt ni bouton. */
function middleAnchor(element: HTMLElement, before: number): Anchor {
  return {
    at: { x: element.clientWidth / 2, y: element.clientHeight / 2 },
    before,
    left: element.scrollLeft,
    top: element.scrollTop,
  };
}

/**
 * Le zoom, en points par case, et le point de la coupe qui reste sous le doigt. Tant que le
 * joueur n'a pas zoomé, il suit `start` : la coupe mesurée large s'ouvre un peu plus près ; une
 * coupe déjà ouverte qui s'élargit garde alors le milieu de l'écran en place.
 */
export function useCutZoom(element: HTMLElement | null, start: number, floor: number): CutZoom {
  const [k, setK] = useState(start);
  const [touched, setTouched] = useState(false);
  const [seen, setSeen] = useState(start);
  if (seen !== start) {
    setSeen(start);
    if (!touched) setK(start);
  }
  const anchor = useRef<Anchor | null>(null);
  const laid = useRef(k);
  const zoom = useCallback(
    (factor: number, at?: ScreenPoint) => {
      setTouched(true);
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
    [element, floor],
  );
  useLayoutEffect(() => {
    const before = laid.current;
    laid.current = k;
    if (element === null) return;
    const held = anchor.current ?? (before === k ? null : middleAnchor(element, before));
    anchor.current = null;
    if (held === null) return;
    element.scrollLeft = anchoredScroll(held.left, held.at.x, held.before, k);
    element.scrollTop = anchoredScroll(held.top, held.at.y, held.before, k);
  }, [element, k]);
  usePinch(element, zoom);
  return { k, zoom };
}

/** Deux doigts écartés, ou la molette avec Ctrl (le pincement d'un pavé tactile). */
function usePinch(element: HTMLElement | null, zoom: CutZoom["zoom"]): void {
  useEffect(() => {
    if (element === null) return;
    let gap = 0;
    const local = (x: number, y: number): ScreenPoint => {
      const box = element.getBoundingClientRect();
      return { x: x - box.left, y: y - box.top };
    };
    const spread = (touches: TouchList): { gap: number; at: ScreenPoint } | null => {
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
      const factor = pinchFactor(gap, now.gap);
      if (factor !== null) zoom(factor, now.at);
      gap = now.gap;
    };
    const onWheel = (event: WheelEvent): void => {
      const factor = wheelZoomFactor(event);
      if (factor === null) return;
      event.preventDefault();
      zoom(factor, local(event.clientX, event.clientY));
    };
    element.addEventListener("touchstart", onTouch, { passive: false });
    element.addEventListener("touchmove", onTouch, { passive: false });
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      element.removeEventListener("touchstart", onTouch);
      element.removeEventListener("touchmove", onTouch);
      element.removeEventListener("wheel", onWheel);
    };
  }, [element, zoom]);
}

/**
 * La coupe doit-elle se poser ? Montrée, et pas déjà posée pour cette clé (votre zone, votre
 * case) : ni le zoom du joueur ni une coupe qui s'élargit ne la font recommencer.
 */
export function shouldLand(hidden: boolean, landed: string | null, key: string): boolean {
  return !hidden && landed !== key;
}

/**
 * Montrée, la coupe se pose sur la cellule du joueur ; lors d'une remontée, elle part de
 * l'ancienne zone et monte jusqu'à la nouvelle, la cellule au centre.
 */
export function useCutLanding(
  element: HTMLElement | null,
  hidden: boolean,
  you: ScreenPoint,
  from: ScreenPoint | null,
  /** Ce qui fait se reposer la coupe : votre zone et votre case, pas le zoom. */
  key: string,
): void {
  const landed = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (element === null || !shouldLand(hidden, landed.current, key)) return;
    landed.current = key;
    if (from === null) {
      centerCut(element, you, false);
      return;
    }
    centerCut(element, from, false);
    centerCut(element, you, true);
  }, [element, hidden, key, you, from]);
  // Cachée, elle se reposera sur la cellule en revenant.
  useEffect(() => {
    if (hidden) landed.current = null;
  }, [hidden]);
}
