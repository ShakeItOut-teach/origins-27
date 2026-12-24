import { LETTER_PX } from "./mapBoxes";
import type { Box } from "./mapBoxes";
import { HOME_PX } from "./mapLabels";
import { lineBox } from "./nearCamera";
import { buttonBoxes, hitsAny, isInside, solidBoxes } from "./oceanLabels";
import type { LabelScene } from "./oceanLabels";
import { cellSize, project } from "./worldView";
import type { WorldCamera, WorldFrame } from "./worldView";

interface Spot {
  readonly x: number;
  readonly y: number;
}

export interface TripWay {
  readonly home: Spot;
  readonly to: Spot;
  readonly reach: number;
  readonly text: string;
}

export interface TripRoom {
  readonly camera: WorldCamera;
  readonly frame: WorldFrame;
  readonly scene: LabelScene;
}

export const TRIP_CLEAR = 64;
export const TRIP_STOP = 36;
export const TIME_DOWN = 28;
const TIME_HIGH = 28;
const TIME_PAD = 40;
const STEP = 6;

export function groupAlong(long: number, reach: number): number {
  const from = Math.min(TRIP_CLEAR, long / 2);
  return from + reach * Math.max(0, long - from - TRIP_STOP);
}

export function timeSpot(
  { home, to, reach, text }: TripWay,
  { camera, frame, scene }: TripRoom,
): Spot {
  const cell = cellSize(camera, frame);
  const long = Math.hypot(to.x - home.x, to.y - home.y) * cell;
  const at = (along: number): Spot => ({
    x: home.x + ((to.x - home.x) * along) / long,
    y: home.y + ((to.y - home.y) * along) / long,
  });
  const group = groupAlong(long, reach);
  const boxAt = (spot: Spot): Box => {
    const { x, y } = project(camera, frame, spot);
    return { x, y: y + TIME_DOWN, width: text.length * LETTER_PX + TIME_PAD, height: TIME_HIGH };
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
