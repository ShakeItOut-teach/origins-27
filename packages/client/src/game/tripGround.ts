import { useMemo } from "react";
import type { CutTrip } from "./cutTrips";
import type { DropSpot } from "./dropScene";
import { DROP_RING_PX } from "./dropScene";
import type { Box } from "./mapBoxes";
import { HOME_PX, RING_PX } from "./mapLabels";
import { screenBlocks, slid } from "./nearCamera";
import type { ScreenTools } from "./nearCamera";
import type { NearGround } from "./nearGround";
import { NEAR_RING_PX } from "./nearGround";
import type { OceanCrowd } from "./oceanScene";
import type { Spot } from "./tripRoad";
import { swimScene, tripMarks } from "./tripScene";
import type { SwimScene, TripGround } from "./tripScene";
import { useSteady } from "./useSteady";
import { cellSize } from "./worldView";
import type { WorldFrame } from "./worldView";

const DROP_HOME_PX = 92;

const EDGE_PX = 8;

const inside = ({ width, height }: WorldFrame): Box => ({
  x: 0,
  y: 0,
  width: width - 2 * EDGE_PX,
  height: height - 2 * EDGE_PX,
});

export function dropGround(
  spots: ReadonlyMap<string, DropSpot>,
  frame: WorldFrame,
  tools: ScreenTools,
): TripGround {
  return {
    home: { x: frame.width / 2, y: frame.height / 2 },
    cell: 1,
    isFar: false,
    places: [...spots.values()],
    buttons: screenBlocks(frame, tools).buttons,
    homeRing: DROP_HOME_PX,
    ring: DROP_RING_PX,
    room: inside(frame),
    isShut: true,
  };
}

export interface OceanLay {
  readonly home: Spot;
  readonly cell: number;
  readonly frame: WorldFrame;
  readonly crowd: OceanCrowd;
  readonly near: NearGround;
}

export function oceanGround({ home, cell, frame, crowd, near }: OceanLay): TripGround {
  const isFar = crowd.isFree === null;
  const { start, foldBelow, quiet } = near;
  const isNear = !isFar && Math.abs(cell - cellSize(start, frame)) < 1;
  const shift = { x: (start.x - home.x) * cell, y: (start.y - home.y) * cell };
  return {
    home,
    cell,
    isFar,
    places: crowd.places,
    buttons: isNear
      ? quiet.map((box) => ({
          ...box,
          x: (box.x - home.x) * cell,
          y: (box.y - home.y) * cell,
        }))
      : [],
    homeRing: HOME_PX,
    ring: cell >= foldBelow ? NEAR_RING_PX : RING_PX,
    room: isNear ? slid(inside(frame), shift.x, shift.y) : null,
    isShut: false,
  };
}

export function useSwimScene(
  trips: readonly CutTrip[],
  placed: ReadonlyMap<string, Spot>,
  ground: TripGround,
): SwimScene {
  const steady = useSteady(trips, tripMarks(trips));
  return useMemo(() => swimScene(steady, placed, ground), [steady, placed, ground]);
}
