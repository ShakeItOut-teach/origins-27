import { sameShown } from "./motion";
import { isFighting, isHeadingBack, middleAt } from "./tripPose";
import type { Moment, RoadShift } from "./tripPose";
import type { Road } from "./tripRoad";
import type { SwimScene } from "./tripScene";
import type { SwimShot } from "./tripPaint";
import type { Spot, WorldFrame } from "./worldView";

export interface Frames {
  readonly ask: (step: (at: number) => void) => number;
  readonly drop: (id: number) => void;
}

export interface SwimPlace {
  readonly home: Spot;
  readonly cell: number;
  readonly frame: WorldFrame;
}

export interface SwimMoment {
  readonly scene: SwimScene;
  readonly now: number;
  readonly place: SwimPlace;
  readonly isShown: boolean;
  readonly isStill: boolean;
}

export type SwimDraw = (scene: SwimScene, ways: readonly RoadShift[], shot: SwimShot) => void;

const SETTLE = 0.1;
const JUMP_MS = 1000;

export class GameClock {
  private gap: number | null = null;
  private told = 0;
  private isNew = false;

  tell(now: number): void {
    this.isNew ||= now !== this.told;
    this.told = now;
  }

  read(at: number): number {
    if (this.isNew || this.gap === null) {
      const gap = this.told - at;
      const isFar = this.gap === null || Math.abs(gap - this.gap) > JUMP_MS;
      this.gap = isFar || this.gap === null ? gap : this.gap + (gap - this.gap) * SETTLE;
      this.isNew = false;
    }
    return at + this.gap;
  }
}

const samePlace = (one: SwimPlace | null, other: SwimPlace): boolean =>
  one !== null &&
  one.home.x === other.home.x &&
  one.home.y === other.home.y &&
  one.cell === other.cell &&
  one.frame === other.frame;

interface Way extends RoadShift {
  road: Road;
  before: Road | null;
  since: number;
  part: number;
}

const newWay = (road: Road): Way => ({
  road,
  before: null,
  since: 0,
  part: 1,
  links: [],
  isFresh: false,
});

export class SwimStage {
  private readonly clock = new GameClock();
  private readonly ways = new Map<string, Way>();
  private lined: readonly RoadShift[] = [];
  private shown: SwimMoment | null = null;
  private place: SwimPlace | null = null;
  private image = 0;
  private at = 0;
  private isGlided = false;
  private drawn = "";
  private readonly shot: SwimShot = {
    frame: { width: 0, height: 0 },
    home: { x: 0, y: 0 },
    moment: { now: 0, at: 0, cell: 1, isStill: false },
  };

  constructor(
    private readonly frames: Frames,
    private readonly paint: SwimDraw,
    private readonly bendMs: number,
  ) {}

  get isRunning(): boolean {
    return this.image !== 0;
  }

  private step = (at: number): void => {
    this.image = this.frames.ask(this.step);
    this.at = at;
    if (!this.isGlided) this.draw();
    this.isGlided = false;
  };

  private wake(isAwake: boolean): void {
    if (isAwake === this.isRunning) return;
    if (isAwake) this.image = this.frames.ask(this.step);
    else this.stop();
  }

  stop(): void {
    this.frames.drop(this.image);
    this.image = 0;
    this.at = 0;
    this.isGlided = false;
    for (const way of this.ways.values()) {
      way.links.length = 0;
      way.before = null;
      way.part = 1;
    }
  }

  private line(scene: SwimScene): void {
    const seen = new Set(scene.trips.map(({ id }) => id));
    for (const id of this.ways.keys()) if (!seen.has(id)) this.ways.delete(id);
    this.lined = scene.trips.map(({ id, road }): Way => {
      const known = this.ways.get(id);
      const way = known ?? newWay(road);
      way.isFresh = true;
      if (way.road !== road) {
        way.before = way.links.length === 0 ? null : way.road;
        way.road = road;
        way.since = -1;
        way.part = way.before === null ? 1 : 0;
      }
      this.ways.set(id, way);
      return way;
    });
  }

  private bend(isStill: boolean): void {
    for (const way of this.ways.values()) {
      if (way.before === null) continue;
      if (way.since < 0) way.since = this.at;
      way.part = isStill ? 1 : Math.min(1, (this.at - way.since) / Math.max(1, this.bendMs));
      if (way.part === 1) way.before = null;
    }
  }

  private draw(): void {
    const { shown, place } = this;
    if (shown === null || place === null) return;
    const { scene, isStill, now } = shown;
    this.bend(isStill);
    const { shot, at } = this;
    shot.frame = place.frame;
    shot.home = place.home;
    shot.moment.now = isStill ? now : this.clock.read(at);
    shot.moment.at = at;
    shot.moment.cell = place.cell;
    shot.moment.isStill = isStill;
    this.paint(scene, this.lined, shot);
  }

  private marks({ scene, now, place }: SwimMoment): string {
    const { home, frame, cell } = place;
    const moment: Moment = { now, at: 0, cell, isStill: true };
    const trips = scene.trips.map((trip) =>
      [
        trip.id,
        Math.round(middleAt(trip, moment)),
        isFighting(trip, now),
        isHeadingBack(trip, now),
        now < trip.times.returnsAt,
      ].join(),
    );
    return [home.x, home.y, cell, frame.width, frame.height, ...trips].join(" ");
  }

  show(next: SwimMoment): void {
    const { shown } = this;
    const isNew = next.scene !== shown?.scene;
    const isTurned = next.isStill !== shown?.isStill;
    const isOther = isNew || isTurned;
    const isMoved = !samePlace(this.place, next.place);
    this.shown = next;
    this.place = next.place;
    if (isOther) this.line(next.scene);
    this.clock.tell(next.now);
    this.wake(next.isShown && !next.isStill && next.scene.trips.length > 0);
    if (!next.isShown || !next.isStill) {
      this.drawn = "";
      if (next.isShown && this.at > 0 && (isOther || isMoved)) this.draw();
      return;
    }
    const marks = this.marks(next);
    const isSame = !isTurned && (!isNew || sameShown(next.scene, shown.scene));
    if (isSame && marks === this.drawn) return;
    this.drawn = marks;
    this.draw();
  }

  glide(place: SwimPlace): void {
    this.place = place;
    if (this.shown?.isShown !== true) return;
    if (!this.shown.isStill && this.at === 0) return;
    this.isGlided = this.isRunning;
    this.draw();
  }
}
