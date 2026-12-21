/**
 * Ce que la coupe dessine maintenant (ADR 0143) : ses zones, ses cibles à leur vraie place, ses
 * sorties en route, les eaux riches et le déménagement en cours. Une seule fonction, que la coupe
 * lit à chaque image ; les calques n'enlèvent que ce qui se dessine.
 */
import { playerCell, seasonDay } from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import { cutBands, dropSpots, planeFrame, spreadOut, toPlane } from "./cutLayout";
import type { CutBand, PlaneFrame, PlanePoint } from "./cutLayout";
import { cutShown } from "./cutTargets";
import type { CutShow, CutTarget } from "./cutTargets";
import { cutTrips } from "./cutTrips";
import type { CutTrip } from "./cutTrips";
import { shownTargets, SHOW_ALL } from "./mapFilter";
import type { MapFilter } from "./mapFilter";
import { weekRichWaters } from "./move";

export interface CutPlaced {
  readonly target: CutTarget;
  readonly at: PlanePoint;
}

export interface CutScene {
  readonly frame: PlaneFrame;
  readonly bands: readonly CutBand[];
  /** Les cibles montrées, chacune à sa place. */
  readonly placed: readonly CutPlaced[];
  readonly trips: readonly CutTrip[];
  /** Les eaux riches de la semaine (l'océan ouvert seulement). */
  readonly waters: readonly PlanePoint[];
  /** Le déménagement en cours : où il va. */
  readonly move: PlanePoint | null;
}

/** La case d'une cible qui en a une ; les lieux et les proies n'en ont pas. */
function cellOf(target: CutTarget): OceanCell | null {
  switch (target.kind) {
    case "rival":
      return target.rival;
    case "deposit":
      return target.deposit;
    case "predator":
      return target.predator;
    case "place":
    case "prey":
      return null;
  }
}

/** Chaque cible à sa place : sa case, ou une place libre autour de vous. */
export function placeTargets(
  frame: PlaneFrame,
  targets: readonly CutTarget[],
  within?: { readonly rFrom: number; readonly rTo: number },
): CutPlaced[] {
  const anchored = targets.flatMap((target) => {
    const cell = cellOf(target);
    return cell === null ? [] : [{ id: target.id, at: toPlane(frame, cell) }];
  });
  const apart = spreadOut(
    frame,
    anchored.map((entry) => entry.at),
  );
  const fixed = new Map(anchored.map((entry, index) => [entry.id, apart[index] ?? entry.at]));
  const loose = targets.filter((target) => !fixed.has(target.id));
  const spots = dropSpots(frame, [...fixed.values()], loose.length, within);
  const free = new Map(loose.map((target, index) => [target.id, spots[index]]));
  return targets.map((target) => ({
    target,
    at: fixed.get(target.id) ?? free.get(target.id) ?? { u: 0, r: frame.r0 },
  }));
}

export function cutScene(
  state: PlayerState,
  show: CutShow,
  filter: MapFilter = SHOW_ALL,
): CutScene {
  const frame = planeFrame(playerCell(state), state.zone, show.world);
  const all = cutTrips(state);
  const trips = filter.marches ? all : [];
  const targets = shownTargets(
    cutShown(
      state,
      show,
      all.map((trip) => trip.target),
    ),
    filter,
  );
  const move = state.move === null ? null : toPlane(frame, state.move);
  const bands = cutBands(frame, state.zone, seasonDay(state, state.now));
  return {
    frame,
    bands,
    placed: placeTargets(
      frame,
      targets,
      bands.find((band) => band.mine),
    ),
    trips,
    waters: show.world ? weekRichWaters(state).map((water) => toPlane(frame, water)) : [],
    move,
  };
}

/** La case demandée par un rapport : la cible qui s'y trouve, s'il y en a une. */
export function targetAt(
  placed: readonly CutPlaced[],
  spot: { readonly x: number; readonly y: number },
): CutTarget | null {
  const found = placed.find(
    ({ target }) =>
      target.kind === "rival" && target.rival.x === spot.x && target.rival.y === spot.y,
  );
  return found?.target ?? null;
}
