/**
 * Ce que la coupe dessine maintenant (ADR 0141) : ses cibles, leur place, ses zones, ses sorties
 * en route, et la hauteur de votre cellule. Une seule fonction, que la coupe lit à chaque image.
 */
import { seasonDay } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { cutBands, cutSpots, youSpot } from "./cutLayout";
import type { CutBand, CutSpot } from "./cutLayout";
import { cutShown } from "./cutTargets";
import type { CutShow, CutTarget } from "./cutTargets";
import { cutTrips } from "./cutTrips";
import type { CutTrip } from "./cutTrips";

export interface CutScene {
  readonly targets: readonly CutTarget[];
  readonly spots: readonly CutSpot[];
  readonly bands: readonly CutBand[];
  readonly trips: readonly CutTrip[];
  /** La hauteur de votre cellule dans la coupe, en points. */
  readonly youY: number;
}

export function cutScene(state: PlayerState, show: CutShow, wide: boolean): CutScene {
  const trips = cutTrips(state);
  const targets = cutShown(
    state,
    show,
    trips.map((trip) => trip.target),
  );
  const bands = cutBands(state.zone, seasonDay(state, state.now), {
    world: show.world,
    wide,
    count: targets.length,
  });
  const mine = bands.find((band) => band.mine);
  const youY = (mine?.top ?? 0) + youSpot(targets.length, wide).y;
  return { targets, spots: cutSpots(targets.length, wide), bands, trips, youY };
}

/** La case demandée par un rapport : la cible qui s'y trouve, s'il y en a une. */
export function targetAt(
  targets: readonly CutTarget[],
  spot: { readonly x: number; readonly y: number },
): CutTarget | null {
  const found = targets.find(
    (target) => target.kind === "rival" && target.rival.x === spot.x && target.rival.y === spot.y,
  );
  return found ?? null;
}
