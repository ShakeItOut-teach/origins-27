/**
 * Le regard posé sur la coupe (ADR 0143) : sa taille, son zoom, et les gestes qui le déplacent
 * (revenir à soi, aller à une zone, aller à une case). Avant l'océan, la goutte ne se zoome pas :
 * ses outils n'existent pas encore (F-03).
 */
import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { planePx, toPlane } from "./cutLayout";
import type { PlaneFrame, PlanePoint, Point } from "./cutLayout";
import { ZOOM, ZOOM_STEP, zoomFloor } from "./cutZoom";
import { centerCut, useCutLanding, useCutViewport, useCutZoom, WIDE_CUT } from "./useCutView";
import type { CutView } from "./useCutView";

export interface CutCamera {
  readonly frame: RefObject<HTMLDivElement | null>;
  readonly view: CutView;
  /** Points d'écran par case. */
  readonly k: number;
  /** Votre cellule, en points dans la coupe. */
  readonly you: Point;
  readonly px: (point: PlanePoint) => Point;
  /** `null` au bout du zoom de ce côté, et dans la goutte. */
  readonly zoomIn: (() => void) | null;
  readonly zoomOut: (() => void) | null;
  /** Aller à cette distance du centre, sans quitter la verticale du regard. */
  readonly goR: (r: number) => void;
  readonly goCell: (cell: Point) => void;
  readonly toYou: () => void;
}

export interface CutLandingAsk {
  readonly hidden: boolean;
  /** Une remontée : la distance au centre de la zone quittée, d'où la coupe part. */
  readonly fromR: number | null;
  /** Ce qui fait se reposer la coupe sur vous : votre zone et votre case. */
  readonly key: string;
}

export function useCutCamera(plane: PlaneFrame, world: boolean, land: CutLandingAsk): CutCamera {
  const frame = useRef<HTMLDivElement>(null);
  const view = useCutViewport(frame);
  const start = view.width >= WIDE_CUT ? ZOOM.wide : ZOOM.phone;
  const floor = world ? zoomFloor(view.height, plane.rBottom - plane.rTop) : start;
  const zoomed = useCutZoom(frame, start, floor);
  const k = world ? zoomed.k : start;
  const px = (point: PlanePoint): Point => planePx(plane, k, point);
  const you = px({ u: 0, r: plane.r0 });
  const from = land.fromR === null ? null : px({ u: 0, r: land.fromR });
  useCutLanding(frame, land.hidden, you, from, land.key);
  const zoom = (factor: number): (() => void) | null => {
    const room = factor > 1 ? k < ZOOM.max : k > floor;
    return world && room
      ? () => {
          zoomed.zoom(factor);
        }
      : null;
  };
  // Les touches + et − agrandissent et réduisent, où que soit le focus dans la carte.
  const keyZoom = useRef(zoomed.zoom);
  keyZoom.current = zoomed.zoom;
  useEffect(() => {
    const map = frame.current?.closest("section");
    if (!world || map === null || map === undefined) return undefined;
    const keys = (event: KeyboardEvent): void => {
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === "+" || event.key === "=") keyZoom.current(ZOOM_STEP);
      if (event.key === "-") keyZoom.current(1 / ZOOM_STEP);
    };
    map.addEventListener("keydown", keys);
    return () => {
      map.removeEventListener("keydown", keys);
    };
  }, [world]);
  return {
    frame,
    view,
    k,
    you,
    px,
    zoomIn: zoom(ZOOM_STEP),
    zoomOut: zoom(1 / ZOOM_STEP),
    goR: (r) => {
      const u = (view.left + view.width / 2) / k + plane.uMin;
      centerCut(frame.current, px({ u, r }), true);
    },
    goCell: (cell) => {
      centerCut(frame.current, px(toPlane(plane, cell)), true);
    },
    toYou: () => {
      centerCut(frame.current, you, true);
    },
  };
}
