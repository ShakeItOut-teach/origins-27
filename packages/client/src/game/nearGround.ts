import { playerCell, visiblePlaces, visiblePrey } from "@o27/core";
import type { OceanCell, Place, PlayerState, Prey } from "@o27/core";
import { targetById, targetName } from "./cutTargets";
import type { CutShow } from "./cutTargets";
import type { Being, NearBeing } from "./mapBeings";
import { BoxSet, LETTER_PX, overlaps } from "./mapBoxes";
import type { Box } from "./mapBoxes";
import { HOME_PX, RING_GAP, RING_PX, standOut, TIME_HIGH } from "./mapLabels";
import { aimedAngle, aimedCell } from "./mapTrips";
import { marches } from "./marches";
import type { March } from "./marches";
import { clearShift, screenBlocks, slid, tickBoxes } from "./nearCamera";
import type { ScreenTools } from "./nearCamera";
import { BARE_PX, nearSpots } from "./nearSpots";
import type { IsFree, NearItem } from "./nearSpots";
import type { Lang } from "./text";
import { cellSize, keepInside, startSpan } from "./worldView";
import type { WorldCamera, WorldFrame } from "./worldView";

export const NEAR_RING_PX = 44;
const NEAR_LINE = 14;
const NEAR_TEXT = 80;
const NEAR_MIN = 72;
const NEAR_PAD = 10;
const NEAR_GAP = 6;
const NAME_ROOM = 36;
const DOT_PX = 14;
const WIDEST = { width: 560, height: 600 } as const;
const VISITOR_WIDE = 96;
const VISITOR_BAND = 3;
const SPAN_TRIES = [1, 0.93, 1.07, 0.87, 1.14] as const;
const ZOOM_COST = 0.5;
const FOLD = 0.863;
const roomBeside = (ring: number): number => Math.ceil((ring + NEAR_RING_PX) / FOLD) - NEAR_RING_PX;
const HOME_ROOM = roomBeside(HOME_PX);
const AIMED_ROOM = roomBeside(RING_PX);
const TOUCHING = 1;
const MOVE_RING = 48;
const MOVE_SAID = { y: 38, width: 160, height: 24 } as const;

type NearSubject =
  | { readonly being: NearBeing; readonly march: null }
  | { readonly being: null; readonly march: March };

export type NearPlaced = NearSubject & {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly box: Box;
  readonly isBare: boolean;
};

export interface NearGround {
  readonly start: WorldCamera;
  readonly placed: readonly NearPlaced[];
  readonly foldBelow: number;
  readonly quiet: readonly Box[];
}

export interface NearLook extends ScreenTools {
  readonly show: CutShow;
  readonly lang: Lang;
  readonly beings: readonly Being[];
  readonly aimed: ReadonlySet<string>;
  readonly frame: WorldFrame;
  readonly line: readonly string[];
}

export function nearSize(
  name: string,
  ring = NEAR_RING_PX,
): { readonly width: number; readonly height: number } {
  let lines = 1;
  let long = 0;
  let widest = 0;
  for (const word of name.split(" ")) {
    const wide = word.length * LETTER_PX;
    const joined = long === 0 ? wide : long + LETTER_PX + wide;
    if (long > 0 && joined > NEAR_TEXT) lines += 1;
    long = long > 0 && joined > NEAR_TEXT ? wide : joined;
    widest = Math.max(widest, long);
  }
  return {
    width: Math.max(NEAR_MIN, Math.min(NEAR_TEXT, widest) + NEAR_PAD),
    height: ring + lines * NEAR_LINE + NEAR_GAP,
  };
}

export const nearItem = (from: Place | Prey, name: string, ring = NEAR_RING_PX): NearItem => ({
  id: from.id,
  angle: Math.atan2(from.y, from.x),
  band: from.band,
  ...nearSize(name, ring),
});

export const visitorItem = (
  state: PlayerState,
  { id, name }: March,
  ring = NEAR_RING_PX,
): NearItem => {
  const { width, height } = nearSize(name, ring);
  const angle = aimedAngle(state, id);
  return { id, angle, band: VISITOR_BAND, width: Math.max(VISITOR_WIDE, width), height };
};

interface Crowd {
  readonly rings: readonly Box[];
  readonly labels: readonly Box[];
  readonly dots: readonly Box[];
  readonly aimed: readonly Box[];
}

function crowdOf(
  state: PlayerState,
  look: NearLook,
  cell: number,
  quiet: readonly Box[] = [],
): Crowd {
  const { frame, lang, aimed } = look;
  const home = playerCell(state);
  const near = look.beings
    .map((being): Being => ({ ...being, x: being.x - home.x, y: being.y - home.y }))
    .filter(({ x, y }) => Math.abs(x) * cell < frame.width && Math.abs(y) * cell < frame.height);
  const { standing } = standOut(near, {
    cell,
    home: { x: 0, y: 0 },
    aimed,
    nameOf: (being) => targetName(being, lang),
    quiet,
    high: NAME_ROOM,
  });
  const at = ({ x, y }: Being, size: number): Box => ({
    x: x * cell,
    y: y * cell,
    width: size,
    height: size,
  });
  const labelsOf = (found: typeof standing): Box[] =>
    found.flatMap(({ box }) => (box === null ? [] : [box]));
  const led = standing.filter(({ item }) => aimed.has(item.id));
  return {
    rings: standing.map(({ item }) => at(item, RING_PX + RING_GAP)),
    labels: labelsOf(standing),
    aimed: [...led.map(({ item }) => at(item, AIMED_ROOM)), ...labelsOf(led)],
    dots: near.map((being) => at(being, DOT_PX)),
  };
}

const freeOf = (boxes: readonly Box[]): IsFree => {
  const set = new BoxSet(boxes);
  return (box) => !set.hits(box);
};

type Neighbour = NearSubject & { readonly item: NearItem };

function neighbours(state: PlayerState, look: NearLook): Neighbour[] {
  const { show, lang } = look;
  const at = ({ id }: { readonly id: string }) => ({ id, side: "pve", x: 0, y: 0 }) as const;
  const nearby = (being: NearBeing, from: Place | Prey): Neighbour => ({
    being,
    march: null,
    item: nearItem(from, targetName(being, lang)),
  });
  const places = visiblePlaces(state.worldSeed, state.slot).map((place) =>
    nearby({ ...at(place), kind: "place", place }, place),
  );
  const prey = show.prey ? visiblePrey(state.worldSeed, state.slot) : [];
  return [...places, ...prey.map((one) => nearby({ ...at(one), kind: "prey", prey: one }, one))];
}

function visitors(state: PlayerState, look: NearLook, known: ReadonlySet<string>): Neighbour[] {
  if ([...look.aimed].every((id) => known.has(id))) return [];
  return marches(state, (id) => targetById(state, look.show, id), look.lang)
    .filter(({ id }) => !known.has(id) && aimedCell(state, id) === null)
    .map((march): Neighbour => {
      const item = visitorItem(state, march);
      return { being: null, march, item: { ...item, height: item.height + TIME_HIGH } };
    });
}

function bestStart(state: PlayerState, look: NearLook): WorldCamera {
  const home = playerCell(state);
  const blocks = screenBlocks(look.frame, look, look.line);
  const tried = SPAN_TRIES.map((part) => {
    const span = startSpan(look.frame) * part;
    const cell = cellSize({ ...home, span }, look.frame);
    const crowd = crowdOf(state, look, cell);
    const shift = clearShift(crowd, blocks, look.frame);
    const start = keepInside({ x: home.x + shift.x / cell, y: home.y + shift.y / cell, span });
    return { start, cost: shift.cost + ZOOM_COST * Math.abs(1 - part) };
  });
  return tried.reduce((best, one) => (one.cost < best.cost ? one : best)).start;
}

export function fittedNear(
  placed: readonly NearPlaced[],
  home: OceanCell,
  cell: number,
  aimed: ReadonlySet<string>,
  targets: readonly OceanCell[],
): readonly NearPlaced[] {
  const ringOf = ({ x, y }: OceanCell, size: number): Box => ({
    x: x * cell,
    y: y * cell,
    width: size,
    height: size,
  });
  const labelOf = ({ x, y, box }: NearPlaced): Box => {
    const height = box.height - NEAR_RING_PX;
    return {
      x: x * cell,
      y: y * cell + (NEAR_RING_PX + height) / 2,
      width: box.width - TOUCHING,
      height: height - TOUCHING,
    };
  };
  const rings = [
    ringOf(home, HOME_PX),
    ...placed.map((one) => ringOf(one, NEAR_RING_PX)),
    ...targets.map((one) => ringOf(one, RING_PX)),
  ];
  const labels = placed.filter(({ id, isBare }) => aimed.has(id) && !isBare).map(labelOf);
  return placed.map((one): NearPlaced => {
    if (one.isBare || aimed.has(one.id)) return one;
    const label = labelOf(one);
    if (![...rings, ...labels].some((other) => overlaps(label, other))) {
      labels.push(label);
      return one;
    }
    return { ...one, isBare: true, box: { x: 0, y: 0, width: BARE_PX, height: BARE_PX } };
  });
}

function moveBoxes({ move }: PlayerState, home: OceanCell, cell: number): Box[] {
  if (move === null) return [];
  const [x, y] = [(move.x - home.x) * cell, (move.y - home.y) * cell];
  return [{ x, y, width: MOVE_RING, height: MOVE_RING }, slid({ x: 0, ...MOVE_SAID }, x, y)];
}

export function nearGround(state: PlayerState, look: NearLook): NearGround {
  const { frame, beings } = look;
  const home = playerCell(state);
  const start = bestStart(state, look);
  const cell = cellSize(start, frame);
  const middle = { x: (start.x - home.x) * cell, y: (start.y - home.y) * cell };
  const blocks = screenBlocks(frame, look, look.line);
  const line = slid(blocks.line, middle.x, middle.y);
  const buttons = blocks.buttons.map((box) => slid(box, middle.x, middle.y));
  const crowd = crowdOf(state, look, cell, [line, ...buttons]);
  const quiet = [line, ...buttons].map((box) => ({
    ...box,
    x: home.x + box.x / cell,
    y: home.y + box.y / cell,
  }));
  const room = {
    ...middle,
    width: Math.min(frame.width, WIDEST.width),
    height: Math.min(frame.height, WIDEST.height),
  };
  const solid = [
    { x: 0, y: 0, width: HOME_ROOM, height: HOME_ROOM },
    ...moveBoxes(state, home, cell),
    ...buttons,
    ...crowd.aimed,
  ];
  const fixed = [
    ...solid,
    line,
    ...tickBoxes(start, frame).map((box) => slid(box, middle.x, middle.y)),
    ...crowd.dots,
  ];
  const own = neighbours(state, look);
  const known = new Set([...beings.map(({ id }) => id), ...own.map(({ item }) => item.id)]);
  const found = [...own, ...visitors(state, look, known)];
  const spots = nearSpots(
    found.map(({ item }) => item),
    room,
    {
      named: [
        freeOf([...fixed, ...crowd.rings, ...crowd.labels]),
        freeOf([...fixed, ...crowd.rings]),
        freeOf(fixed),
        freeOf([...solid, line, ...crowd.dots]),
      ],
      bare: [freeOf([...solid, line]), freeOf(solid)],
    },
  );
  const placed = found.flatMap((one): NearPlaced[] => {
    const { id } = one.item;
    const spot = spots.get(id);
    if (spot === undefined) return [];
    const { width, height } = spot;
    const isBare = height === BARE_PX;
    const down = isBare ? 0 : (height - NEAR_RING_PX) / 2;
    const at = { x: home.x + spot.x / cell, y: home.y + (spot.y - down) / cell };
    const spotted = { id, ...at, box: { x: 0, y: down, width, height }, isBare };
    if (one.being === null) return [{ ...spotted, being: null, march: one.march }];
    return [{ ...spotted, being: { ...one.being, ...at }, march: null }];
  });
  return { start, placed, foldBelow: cell * FOLD, quiet };
}
