import { createPlayer, DAY_MS, partyOf, playerCell } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { CutTrip } from "./cutTrips";
import { dropScene, dropSpots } from "./dropScene";
import { oceanBeings } from "./mapBeings";
import type { Box } from "./mapBoxes";
import { SHOW_ALL } from "./mapFilter";
import { nearGround } from "./nearGround";
import { oceanCrowd } from "./oceanScene";
import { dropGround, oceanGround } from "./tripGround";
import type { Beats } from "./tripGait";
import type { Moment } from "./tripPose";
import type { Spot } from "./tripRoad";
import { labelBeside, swimScene } from "./tripScene";
import type { SwimTrip, TripGround } from "./tripScene";
import { cellSize } from "./worldView";
import type { WorldFrame } from "./worldView";

const SEASON = 1_800_000_000_000;
const SHOW = { prey: true, world: true, predators: true };
export const PHONE: WorldFrame = { width: 375, height: 640 };
export const TALL: WorldFrame = { width: 412, height: 740 };
export const DESK: WorldFrame = { width: 1024, height: 700 };
export const BEATS: Beats = { beat: 420, stroke: 900, sway: 1600, drift: 3200 };
export const TIMES = {
  startedAt: 0,
  arrivesAt: 60_000,
  leavesAt: 70_000,
  returnsAt: 130_000,
  cancelled: false,
};

export const army = (total: number): CutTrip["party"] =>
  partyOf({ hunter: total / 3, armored: total / 3, swift: total / 3 });

export const tripTo = (target: string, more: Partial<CutTrip> = {}): CutTrip => ({
  target,
  phase: "out",
  reach: 0,
  leftMs: 0,
  times: TIMES,
  party: army(45),
  left: null,
  load: null,
  ...more,
});

export interface Lay {
  readonly ground: TripGround;
  readonly placed: ReadonlyMap<string, Spot>;
  readonly ids: readonly string[];
}

export const playerAt = (slot: number): PlayerState => ({
  ...createPlayer(7, SEASON, SEASON + 5 * DAY_MS, { worldSeed: 27, slot }),
  tier: 9,
});

export function dropLay(slot: number, frame: WorldFrame): Lay {
  const state = playerAt(slot);
  const tools = { tools: 1, zoom: 0, dock: 2 };
  const placed = dropSpots(state, SHOW, "fr", { frame, ...tools });
  const ids = dropScene(state, SHOW, "fr").targets.map(({ id }) => id);
  return { ground: dropGround(placed, frame, tools), placed, ids };
}

export function oceanLay(slot: number, frame: WorldFrame, zoom = 1): Lay {
  const state = playerAt(slot);
  const beings = oceanBeings(state, SHOW, SHOW_ALL);
  const base = { show: SHOW, lang: "fr", beings } as const;
  const tools = { tools: 2, zoom: 2, dock: 3 };
  const near = nearGround(state, { ...base, aimed: new Set(), frame, line: [], ...tools });
  const cell = cellSize(near.start, frame) * zoom;
  const crowd = oceanCrowd(state, {
    ...base,
    cell,
    touchable: cell >= 8,
    marks: [],
    near: zoom === 1 ? near.placed : [],
    quiet: near.quiet,
  });
  const ground = oceanGround({ home: playerCell(state), cell, frame, crowd, near });
  const placed = new Map([...beings, ...near.placed].map((spot) => [spot.id, spot]));
  return { ground, placed, ids: near.placed.map(({ id }) => id) };
}

export function swimTo({ ground, placed }: Lay, trip: CutTrip): SwimTrip {
  const [made] = swimScene([trip], placed, ground).trips;
  if (made === undefined) throw new Error("trajet attendu");
  return made;
}

export function wallsAround({ ground, placed }: Lay, target: string): Box[] {
  const { home, cell, places, buttons, ring } = ground;
  const to = placed.get(target);
  const px = ({ x, y }: Spot): Spot => ({ x: (x - home.x) * cell, y: (y - home.y) * cell });
  const other = places.filter(
    ({ x, y }) => !(x === to?.x && y === to.y) && !(x === home.x && y === home.y),
  );
  const boxes = other.flatMap((place): Box[] => {
    const at = px(place);
    const label = labelBeside(place.box, ring);
    const said = label === null ? [] : [{ ...label, x: at.x + label.x, y: at.y + label.y }];
    return Math.abs(place.box.y) < ring ? [...said, { ...at, width: ring, height: ring }] : said;
  });
  return [...buttons, ...boxes];
}

export const depthIn = (boxes: readonly Box[], { x, y }: Spot, around = 0): number =>
  Math.max(
    0,
    ...boxes.map((box) =>
      Math.min(
        box.width / 2 + around - Math.abs(x - box.x),
        box.height / 2 + around - Math.abs(y - box.y),
      ),
    ),
  );

export const momentAt = (now: number, more: Partial<Moment> = {}): Moment => ({
  now,
  at: now,
  cell: 1,
  isStill: false,
  ...more,
});
