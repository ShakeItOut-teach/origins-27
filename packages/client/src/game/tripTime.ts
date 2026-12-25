import { LETTER_PX } from "./mapBoxes";
import type { Box } from "./mapBoxes";
import { HOME_PX } from "./mapLabels";
import { lineBox } from "./nearCamera";
import { buttonBoxes, hitsAny, isInside, solidBoxes } from "./oceanLabels";
import type { LabelScene } from "./oceanLabels";
import { cellSize, project } from "./worldView";
import type { Spot, WorldCamera, WorldFrame } from "./worldView";

import { alongRoad, CELL_HALF, groupAlong } from "./tripRoad";
import type { Road, RoadPlace } from "./tripRoad";
import type { SwimTrip } from "./tripScene";

export interface TripWay {
  readonly home: Spot;
  readonly road: Road;
  readonly reach: number;
  readonly text: string;
  readonly down: number;
}

export interface TripRoom {
  readonly camera: WorldCamera;
  readonly frame: WorldFrame;
  readonly scene: LabelScene;
}

const TIME_HIGH = 28;
const TIME_GAP = 3;
const TIME_PAD = 40;
const STEP = 6;

export function timeDown({ leftSlots, seats, road }: SwimTrip, reach: number): number {
  const at: RoadPlace = { x: 0, y: 0, turn: 0, fit: 1 };
  alongRoad(road, groupAlong(road.long, reach) / road.long, at);
  const [c, s] = [Math.abs(Math.cos(at.turn)), Math.abs(Math.sin(at.turn))];
  const spread =
    reach === 1
      ? seats.map(({ y }) => road.to.y - at.y + Math.abs(y))
      : leftSlots.map(({ x, y }) => s * Math.abs(x) + c * Math.abs(y));
  const low = Math.max(0, ...spread);
  return Math.round(low + CELL_HALF + TIME_GAP + TIME_HIGH / 2);
}

export function timeSpot(
  { home, road, reach, text, down }: TripWay,
  { camera, frame, scene }: TripRoom,
): Spot {
  const cell = cellSize(camera, frame);
  const long = (road.long * cell) / road.cell;
  const place: RoadPlace = { x: 0, y: 0, turn: 0, fit: 1 };
  const at = (along: number): Spot => {
    alongRoad(road, along / long, place);
    return { x: home.x + place.x / road.cell, y: home.y + place.y / road.cell };
  };
  const group = groupAlong(long, reach);
  const boxAt = (spot: Spot): Box => {
    const { x, y } = project(camera, frame, spot);
    return { x, y: y + down, width: text.length * LETTER_PX + TIME_PAD, height: TIME_HIGH };
  };
  const shut = [...buttonBoxes(scene, frame), lineBox(scene.line, frame)];
  const clear = [...shut, { ...project(camera, frame, home), width: HOME_PX, height: HOME_PX }];
  const taken = [...clear, ...solidBoxes(scene.solid, camera, frame)];
  if (long === 0) return home;
  for (const others of [taken, clear, shut]) {
    let best: Spot | null = null;
    let least = Infinity;
    for (let along = 0; along <= long; along += STEP) {
      const far = Math.abs(along - group);
      const box = boxAt(at(along));
      if (far >= least || !isInside(box, frame) || hitsAny(box, others)) continue;
      best = at(along);
      least = far;
    }
    if (best !== null) return best;
  }
  return at(group);
}
