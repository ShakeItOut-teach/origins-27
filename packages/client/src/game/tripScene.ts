import { TROOP_IDS } from "@o27/data";
import type { ResourceId, TroopId } from "@o27/data";
import type { CutTrip } from "./cutTrips";
import type { Box } from "./mapBoxes";
import type { TripTimes } from "./mapLayout";
import { slid } from "./nearCamera";
import type { Anchored } from "./oceanLabels";
import { FAR_MAX, formation, SQUAD_MAX, squadOf, survivors } from "./tripCrew";
import { CELL_HALF, roadTo } from "./tripRoad";
import type { Road } from "./tripRoad";
import { seatsAround } from "./tripSeats";
import type { Seat } from "./tripSeats";
import type { Spot } from "./worldView";

export type Swimmer = TroopId | "bubble";

export interface SwimTrip {
  readonly id: string;
  readonly times: TripTimes;
  readonly road: Road;
  readonly crew: readonly Swimmer[];
  readonly slots: readonly Spot[];
  readonly left: readonly number[];
  readonly leftSlots: readonly Spot[];
  readonly seats: readonly Seat[];
  readonly load: ResourceId | null;
}

export interface SwimScene {
  readonly room: Box | null;
  readonly trips: readonly SwimTrip[];
}

export interface TripGround {
  readonly home: Spot;
  readonly cell: number;
  readonly isFar: boolean;
  readonly places: readonly Anchored[];
  readonly buttons: readonly Box[];
  readonly homeRing: number;
  readonly ring: number;
  readonly room: Box | null;
  readonly isShut: boolean;
}

const TAKEN_EVERY = 2;
const TAKEN_FROM = 70;
const TAKEN_TO = 20;
const LEAST_HALF = 24;
const ALONE: readonly Swimmer[] = ["bubble"];
const NOTHING: readonly never[] = [];
const LEAST_LABEL = 10;

const square = ({ x, y }: Spot, size: number): Box => ({ x, y, width: size, height: size });

const isAt = (one: Spot, other: Spot): boolean => one.x === other.x && one.y === other.y;

const holds = (room: Box, { x, y }: Spot): boolean =>
  Math.abs(x - room.x) < room.width / 2 && Math.abs(y - room.y) < room.height / 2;

export function labelBeside({ x, y, width, height }: Box, ring: number): Box | null {
  const down = y < 0 ? -1 : 1;
  const [near, far] = [Math.max(ring / 2, down * y - height / 2), down * y + height / 2];
  if (far - near < LEAST_LABEL) return null;
  return { x, y: (down * (near + far)) / 2, width, height: far - near };
}

const halfOf = (slots: readonly Spot[]): number =>
  Math.max(LEAST_HALF, ...slots.map(({ y }) => Math.abs(y) + CELL_HALF));

function seated(slots: readonly Spot[], seats: readonly Seat[]): readonly Seat[] {
  const order = [...slots.keys()].sort((a, b) => (slots[a]?.y ?? 0) - (slots[b]?.y ?? 0));
  const turned = [...seats].sort((a, b) => b.side - a.side);
  const placed = [...turned];
  for (const [rank, index] of order.entries()) {
    const seat = turned[rank];
    if (seat !== undefined) placed[index] = seat;
  }
  return placed;
}

function takenBy({ dots, long }: Road): Spot[] {
  return dots.filter(
    ({ run }, index) => index % TAKEN_EVERY === 0 && run > TAKEN_FROM && run < long - TAKEN_TO,
  );
}

interface Around {
  readonly to: Spot;
  readonly blocks: readonly Box[];
  readonly label: Box | null;
  readonly room: Box | null;
}

function aroundTarget(target: Spot, ground: TripGround): Around {
  const { home, cell, places, buttons, ring, room } = ground;
  const px = ({ x, y }: Spot): Spot => ({ x: (x - home.x) * cell, y: (y - home.y) * cell });
  const to = px(target);
  let label: Box | null = null;
  const blocks = [...buttons];
  for (const place of places) {
    if (isAt(place, home)) continue;
    const beside = labelBeside(place.box, ring);
    if (isAt(place, target)) {
      if (beside === null) continue;
      if (label !== null) blocks.push(slid(label, to.x, to.y));
      label = beside;
      continue;
    }
    const at = px(place);
    if (beside !== null) blocks.push(slid(beside, at.x, at.y));
    if (Math.abs(place.box.y) < ring) blocks.push(square(at, ring));
  }
  return {
    to,
    blocks,
    label: label === null ? null : slid(label, to.x, to.y),
    room: room !== null && holds(room, to) ? room : null,
  };
}

function crewOf({ party, left }: CutTrip, most: number): Pick<SwimTrip, "crew" | "left"> {
  if (party === null) return { crew: ALONE, left: [0] };
  const crew = squadOf(party, most);
  return { crew, left: left === null ? [...crew.keys()] : survivors(crew, party, left) };
}

function swimTrip(
  trip: CutTrip,
  target: Spot,
  ground: TripGround,
  taken: readonly Spot[],
): SwimTrip {
  const { cell, isFar } = ground;
  const { to, blocks, label, room } = aroundTarget(target, ground);
  const { crew, left } = crewOf(trip, isFar ? FAR_MAX : SQUAD_MAX);
  const slots = formation(crew.length);
  const others = isFar ? NOTHING : taken;
  const road = roadTo({ to, cell, half: halfOf(slots), blocks, label, taken: others, room });
  const home = square({ x: 0, y: 0 }, ground.homeRing);
  const facing = (road.dots.at(-2)?.turn ?? road.turn) + Math.PI;
  const seats =
    trip.party === null
      ? NOTHING
      : seatsAround({
          to,
          facing,
          count: crew.length,
          blocks: [...blocks, home, ...(label === null ? [] : [label])],
          room,
        });
  return {
    id: trip.target,
    times: trip.times,
    road,
    crew,
    slots,
    left,
    leftSlots: formation(left.length),
    seats: seated(slots, seats),
    load: trip.load,
  };
}

export function swimScene(
  trips: readonly CutTrip[],
  placed: ReadonlyMap<string, Spot>,
  ground: TripGround,
): SwimScene {
  const taken: Spot[] = [];
  const swum: SwimTrip[] = [];
  for (const trip of trips) {
    const target = placed.get(trip.target);
    if (target === undefined) continue;
    const made = swimTrip(trip, target, ground, taken);
    taken.push(...takenBy(made.road));
    swum.push(made);
  }
  return { room: ground.isShut ? ground.room : null, trips: swum };
}

export const tripMarks = (trips: readonly CutTrip[]): readonly unknown[] =>
  trips.flatMap(({ target, party, left, load, times }) => [
    target,
    party,
    load,
    left === null ? 0 : TROOP_IDS.map((id) => left[id]).join(),
    times.startedAt,
    times.leavesAt,
    times.returnsAt,
    times.cancelled,
  ]);
