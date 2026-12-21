/**
 * Le regard posé sur la coupe (ADR 0143) : sa taille, son zoom, et les gestes qui le déplacent
 * (revenir à soi, aller à une zone, aller à une case). Avant l'océan, la goutte ne se zoome pas :
 * ses outils n'existent pas encore (F-03).
 */
import type { OceanCell } from "@o27/core";
import { useEffect, useRef, useState } from "react";
import { planePx, toPlane } from "./cutLayout";
import type { PlaneFrame, PlanePoint, ScreenPoint } from "./cutLayout";
import { ZOOM, ZOOM_STEP, keyZoomFactor, zoomFloor } from "./cutZoom";
import { keyForGame } from "./shortcuts";
import { centerCut, useCutLanding, useCutViewport, useCutZoom, WIDE_CUT } from "./useCutView";
import type { CutViewport } from "./useCutView";

export interface CutCamera {
  /** À poser en `ref` sur le cadre qui défile : la coupe se rebranche quand il revient. */
  readonly frame: (element: HTMLDivElement | null) => void;
  /** Le cadre qui défile, pour qui lit son défilement (la règle, les graduations). */
  readonly scroller: HTMLDivElement | null;
  readonly view: CutViewport;
  /** Points d'écran par case. */
  readonly k: number;
  /** Votre cellule, en points dans la coupe. */
  readonly you: ScreenPoint;
  readonly px: (point: PlanePoint) => ScreenPoint;
  /** `null` au bout du zoom de ce côté, et dans la goutte. */
  readonly zoomIn: (() => void) | null;
  readonly zoomOut: (() => void) | null;
  /** Aller à cette distance du centre, sans quitter la verticale du regard. */
  readonly goR: (r: number) => void;
  readonly goCell: (cell: OceanCell) => void;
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
  const [element, frame] = useState<HTMLDivElement | null>(null);
  const view = useCutViewport(element);
  const start = view.width >= WIDE_CUT ? ZOOM.wide : ZOOM.phone;
  const floor = world ? zoomFloor(view.height, plane.rBottom - plane.rTop) : start;
  const zoomed = useCutZoom(element, start, floor);
  const k = world ? zoomed.k : start;
  const px = (point: PlanePoint): ScreenPoint => planePx(plane, k, point);
  const you = px({ u: 0, r: plane.r0 });
  const from = land.fromR === null ? null : px({ u: 0, r: land.fromR });
  // La coupe ne se pose qu'une fois mesurée montrée : à son vrai zoom de départ (T1-213).
  useCutLanding(element, land.hidden || !view.measured, you, from, land.key);
  const zoom = (factor: number): (() => void) | null => {
    const room = factor > 1 ? k < ZOOM.max : k > floor;
    return world && room
      ? () => {
          zoomed.zoom(factor);
        }
      : null;
  };
  // Les touches + et − agrandissent et réduisent, où que soit le focus dans la carte ; jamais
  // avec Ctrl, Alt ou Cmd (le zoom du navigateur), ni dans un champ où l'on écrit.
  const keyZoom = useRef(zoomed.zoom);
  keyZoom.current = zoomed.zoom;
  useEffect(() => {
    const map = element?.closest("section");
    if (!world || map === null || map === undefined) return undefined;
    const keys = (event: KeyboardEvent): void => {
      const target = event.target instanceof HTMLElement ? event.target : null;
      const press = {
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        altKey: event.altKey,
        tag: target?.tagName ?? "",
        editable: target?.isContentEditable === true,
      };
      const factor = keyForGame(press) ? keyZoomFactor(event.key) : null;
      if (factor !== null) keyZoom.current(factor);
    };
    map.addEventListener("keydown", keys);
    return () => {
      map.removeEventListener("keydown", keys);
    };
  }, [element, world]);
  return {
    frame,
    scroller: element,
    view,
    k,
    you,
    px,
    zoomIn: zoom(ZOOM_STEP),
    zoomOut: zoom(1 / ZOOM_STEP),
    goR: (r) => {
      // La verticale regardée, lue au moment du toucher sur le cadre lui-même.
      if (element === null) return;
      const u = (element.scrollLeft + element.clientWidth / 2) / k + plane.uMin;
      centerCut(element, px({ u, r }), true);
    },
    goCell: (cell) => {
      centerCut(element, px(toPlane(plane, cell)), true);
    },
    toYou: () => {
      centerCut(element, you, true);
    },
  };
}
