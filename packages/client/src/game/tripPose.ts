import type { ResourceId } from "@o27/data";
import { BALANCE } from "@o27/data";
import { filamentReach } from "./mapLayout";
import { frac, FULL, mix } from "./numbers";
import { Gait, locoOf, smooth } from "./tripGait";
import type { Beats } from "./tripGait";
import { alongRoad, CELL_HALF, groupAlong, turnBetween } from "./tripRoad";
import type { Road, RoadChange, RoadPlace } from "./tripRoad";
import type { Swimmer, SwimScene, SwimTrip } from "./tripScene";
import type { Spot } from "./worldView";

export interface Pose extends RoadPlace {
  who: Swimmer;
  rank: number;
  isFlipped: boolean;
  isMoving: boolean;
  alpha: number;
  isPushing: boolean;
  load: ResourceId | null;
}

export interface Moment {
  now: number;
  at: number;
  cell: number;
  isStill: boolean;
}

export interface Trail {
  from: number;
  to: number;
  isBack: boolean;
}

interface Link {
  isSeen: boolean;
  x: number;
  y: number;
  turn: number;
  offX: number;
  offY: number;
  offTurn: number;
}

export interface RoadShift extends RoadChange {
  readonly links: Link[];
  isFresh: boolean;
}

const SPEEDUP = BALANCE.expedition.cancelSpeedup;
const STILL_STEP = 12;
const HIDDEN_OUT = 62;
const HIDDEN_BACK = 70;
const ENDS_LONG = 0.82;
const ENDS_WIDE = 0.5;
const BREATH = 0.12;
const FILE = 0.7;
const LUNGE = 8;
const CALM = 0.35;
const TRAIL_GAP = 22;
const TRAIL_HOME = 40;
const TRAIL_TARGET = 24;

const newPose = (): Pose => ({
  who: "bubble",
  rank: 0,
  x: 0,
  y: 0,
  turn: 0,
  fit: 1,
  isFlipped: false,
  isMoving: false,
  alpha: 1,
  isPushing: false,
  load: null,
});

export const turnedAt = ({ times }: SwimTrip): number => times.recalledAt ?? times.leavesAt;

export const isHeadingBack = ({ times }: SwimTrip, now: number): boolean =>
  times.cancelled || now > times.leavesAt;

export const isFighting = ({ times }: SwimTrip, now: number): boolean =>
  !times.cancelled && now >= times.arrivesAt && now <= times.leavesAt;

const longAt = (road: Road, cell: number): number => (road.long * cell) / road.cell;

const headOf = (slots: readonly Spot[]): number => slots[0]?.x ?? 0;

export function middleAt(trip: SwimTrip, moment: Moment): number {
  const { road, times } = trip;
  const reach = filamentReach(times, SPEEDUP, moment.now);
  const run = groupAlong(longAt(road, moment.cell), reach);
  return moment.isStill ? Math.round(run / STILL_STEP) * STILL_STEP : run;
}

interface Leg {
  slots: readonly Spot[];
  rank: number;
  isBack: boolean;
}

interface Turn {
  isBack: boolean;
  isFight: boolean;
  joined: number;
  met: number;
}

export class TripPoser {
  readonly poses: Pose[] = [];
  readonly trail: Trail = { from: 0, to: 0, isBack: false };
  count = 0;
  private readonly there = newPose();
  private readonly gait: Gait;
  private readonly turn: Turn = { isBack: false, isFight: false, joined: 0, met: 0 };
  private readonly leg: Leg = { slots: [], rank: 0, isBack: false };

  constructor(private readonly beats: Beats) {
    this.gait = new Gait(beats);
  }

  private place(road: Road, run: number, cell: number, into: RoadPlace): void {
    alongRoad(road, run / longAt(road, cell), into);
    into.x *= cell / road.cell;
    into.y *= cell / road.cell;
  }

  private link({ links }: RoadShift, rank: number): Link {
    const known = links[rank];
    if (known !== undefined) return known;
    const made = { isSeen: false, x: 0, y: 0, turn: 0, offX: 0, offY: 0, offTurn: 0 };
    links[rank] = made;
    return made;
  }

  private join(way: RoadShift, pose: Pose, cell: number): void {
    const link = this.link(way, pose.rank);
    if (way.isFresh) {
      link.offX = link.isSeen ? link.x - pose.x / cell : 0;
      link.offY = link.isSeen ? link.y - pose.y / cell : 0;
      link.offTurn = link.isSeen ? turnBetween(pose.turn, link.turn) : 0;
    }
    const late = 1 - way.part;
    pose.x += link.offX * cell * late;
    pose.y += link.offY * cell * late;
    pose.turn += link.offTurn * late;
    link.isSeen = true;
    link.x = pose.x / cell;
    link.y = pose.y / cell;
    link.turn = pose.turn;
  }

  private setLeg(slots: readonly Spot[], rank: number, isBack: boolean): void {
    this.leg.slots = slots;
    this.leg.rank = rank;
    this.leg.isBack = isBack;
  }

  private stand(trip: SwimTrip, moment: Moment, into: Pose): void {
    const { times, road } = trip;
    const { now, at, cell, isStill } = moment;
    const { slots, rank, isBack } = this.leg;
    const slot = slots[rank];
    if (slot === undefined) return;
    const { sway, drift } = this.beats;
    const from = isBack ? turnedAt(trip) : times.startedAt;
    const lasts = Math.max(1, (isBack ? times.returnsAt : times.arrivesAt) - from);
    const gone = Math.max(0, Math.min(lasts, now - from));
    const near = smooth(1 - Math.min(gone, lasts - gone) / Math.min(sway, lasts / 2.5));
    const breath = isStill ? 0 : Math.sin((FULL * at) / drift + (isBack ? 2 : 0));
    const stretch = mix(1 + BREATH * breath, ENDS_LONG, near);
    const reach = filamentReach(times, SPEEDUP, now);
    const middle = middleAt(trip, moment);
    this.place(road, middle, cell, into);
    const long = stretch * (1 + FILE * (1 - into.fit) * (1 - near));
    let run = middle + (isBack ? -1 : 1) * slot.x * long;
    run -= Math.max(0, headOf(slots) * stretch - 2) * smooth((reach - 0.55) / 0.45);
    if (!isStill) {
      const rush = Math.min(this.beats.stroke, lasts * 0.28);
      const turn = (rank / slots.length) * 0.5;
      if (isBack) run -= HIDDEN_BACK * smooth(((gone - (lasts - rush)) / rush - turn) / 0.5);
      else run -= HIDDEN_OUT * (1 - smooth((gone / rush - turn) / 0.5));
    }
    this.place(road, Math.max(0, run), cell, into);
    const wide = mix(1 - BREATH * breath, ENDS_WIDE, near) * into.fit;
    into.x -= Math.sin(into.turn) * slot.y * wide;
    into.y += Math.cos(into.turn) * slot.y * wide;
    if (isBack) into.turn += Math.PI;
  }

  private clash(trip: SwimTrip, { at, cell, isStill }: Moment, rank: number, into: Pose): void {
    const seat = trip.seats[rank];
    if (seat === undefined) return;
    const { road } = trip;
    const beat = frac(at / this.beats.stroke + (rank % 2) * 0.5);
    const lunge = isStill ? 0 : LUNGE * Math.sin(Math.PI * Math.min(1, beat / 0.5)) ** 2;
    const part = 1 - lunge / seat.far;
    into.x = (road.to.x * cell) / road.cell + seat.x * part;
    into.y = (road.to.y * cell) / road.cell + seat.y * part;
    into.turn = Math.atan2(-seat.y, -seat.x);
  }

  private blend(into: Pose, to: Pose, part: number): void {
    into.x = mix(into.x, to.x, part);
    into.y = mix(into.y, to.y, part);
    into.turn += turnBetween(into.turn, to.turn) * part;
  }

  private poseAt(index: number): Pose {
    const known = this.poses[index];
    if (known !== undefined) return known;
    const made = newPose();
    this.poses.push(made);
    return made;
  }

  private keepIn({ room }: SwimScene, pose: Pose): void {
    if (room === null) return;
    const wide = room.width / 2 - CELL_HALF - 2;
    const high = room.height / 2 - CELL_HALF - 2;
    pose.x = Math.max(room.x - wide, Math.min(room.x + wide, pose.x));
    pose.y = Math.max(room.y - high, Math.min(room.y + high, pose.y));
  }

  private drawTrail(trip: SwimTrip, moment: Moment): void {
    const { trail } = this;
    trail.isBack = isHeadingBack(trip, moment.now);
    if (isFighting(trip, moment.now)) {
      trail.from = trail.to = 0;
      return;
    }
    const middle = middleAt(trip, moment);
    const front = Math.max(0, headOf(trail.isBack ? trip.leftSlots : trip.slots)) + TRAIL_GAP;
    trail.from = trail.isBack ? TRAIL_HOME : middle + front;
    trail.to = trail.isBack ? middle - front : longAt(trip.road, moment.cell) - TRAIL_TARGET;
  }

  private setTurn(trip: SwimTrip, { now, isStill }: Moment): void {
    const { turn } = this;
    const { stroke } = this.beats;
    const from = turnedAt(trip);
    const lasts = Math.max(1, Math.min(stroke, (trip.times.returnsAt - from) / 3));
    turn.isBack = isHeadingBack(trip, now);
    turn.isFight = isFighting(trip, now) && trip.seats.length > 0;
    const isTurned = isStill || (trip.times.cancelled && from > trip.times.arrivesAt);
    turn.joined = turn.isBack ? (isTurned ? 1 : smooth((now - from) / lasts)) : 0;
    turn.met = isStill ? 1 : smooth((now - trip.times.arrivesAt) / stroke);
  }

  private lay(trip: SwimTrip, moment: Moment, pose: Pose): void {
    const { isBack, isFight, joined, met } = this.turn;
    this.setLeg(trip.slots, pose.rank, false);
    this.stand(trip, moment, pose);
    if ((isFight || isBack) && !trip.times.cancelled && trip.seats.length > 0) {
      this.clash(trip, moment, pose.rank, this.there);
      this.blend(pose, this.there, isBack ? 1 : met);
    }
    const place = isBack ? trip.left.indexOf(pose.rank) : -1;
    if (place < 0) return;
    this.setLeg(trip.leftSlots, place, true);
    this.stand(trip, moment, this.there);
    this.blend(pose, this.there, joined);
  }

  private dress(trip: SwimTrip, pose: Pose, rank: number, isStill: boolean): void {
    const { isBack, isFight, joined } = this.turn;
    const isLost = isBack && !trip.left.includes(rank);
    pose.who = trip.crew[rank] ?? "bubble";
    pose.rank = rank;
    pose.alpha = isLost ? 1 - joined : 1;
    pose.load = isBack && !isLost ? trip.load : null;
    pose.isMoving = !isStill && !isFight;
    pose.isPushing = locoOf(pose.who) === "rampe";
  }

  private faces(trip: SwimTrip, { rank, turn }: Pose): boolean {
    const { isBack, isFight, joined, met } = this.turn;
    if (isFight && met >= 1) return (trip.seats[rank]?.x ?? 0) > 0;
    if (isFight || (isBack && joined < 1)) return Math.cos(turn) < 0;
    return trip.road.to.x < 0 !== isBack;
  }

  pose(scene: SwimScene, trip: SwimTrip, way: RoadShift, moment: Moment): void {
    const { now, at, isStill } = moment;
    this.count = 0;
    if (now < trip.times.startedAt || now >= trip.times.returnsAt) return;
    this.drawTrail(trip, moment);
    this.setTurn(trip, moment);
    const { isBack, isFight, joined } = this.turn;
    for (let rank = trip.crew.length - 1; rank >= 0; rank -= 1) {
      if (isBack && joined >= 1 && !trip.left.includes(rank)) {
        this.link(way, rank).isSeen = false;
        continue;
      }
      const pose = this.poseAt(this.count);
      this.count += 1;
      this.dress(trip, pose, rank, isStill);
      this.lay(trip, moment, pose);
      pose.isFlipped = this.faces(trip, pose);
      if (!isStill) this.gait.swim(pose, at, isFight ? CALM : 1);
      this.keepIn(scene, pose);
      this.join(way, pose, moment.cell);
      this.keepIn(scene, pose);
    }
    way.isFresh = false;
  }
}
