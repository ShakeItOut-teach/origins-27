import type { TroopId } from "@o27/data";
import { WASH_TOKEN } from "./engrave";
import { FULL } from "./numbers";
import { readyBoard, sharpness, spareBoard } from "./readyBoard";
import { tokenMs, tokenValue } from "./tokens";
import { paintBubble, paintLoad, paintWake } from "./tripMotes";
import type { MoteInk } from "./tripMotes";
import { shift } from "./tripGait";
import type { Beats } from "./tripGait";
import { TripPoser } from "./tripPose";
import type { Moment, Pose, RoadShift, Trail } from "./tripPose";
import { alongRoad } from "./tripRoad";
import type { RoadPlace } from "./tripRoad";
import type { SwimScene } from "./tripScene";
import { bakeStamp, POSES, STAMP_PX } from "./tripStamp";
import type { Stamp, StampInk } from "./tripStamp";
import type { Spot, WorldFrame } from "./worldView";

export interface SwimInk extends StampInk, MoteInk {
  readonly out: string;
  readonly back: string;
}

export interface SwimShot {
  frame: WorldFrame;
  home: Spot;
  readonly moment: Moment;
}

type Brush = CanvasRenderingContext2D;

const COLUMNS = 6;
const DOT_STEP = 7;
const DOT_SIZE = 1.4;
const EDGE = 40;
const STAMPS = { px: 0, made: new Map<TroopId, Stamp>() };

export function readSwimInk(cell: string): SwimInk {
  const read = (name: string): string => tokenValue(name).trim();
  return {
    line: read("--text"),
    paper: read("--panel"),
    night: read("--night"),
    soft: read("--text-soft"),
    cell: read(cell),
    washes: {
      prussian: read(WASH_TOKEN.prussian),
      madder: read(WASH_TOKEN.madder),
      gamboge: read(WASH_TOKEN.gamboge),
      verdigris: read(WASH_TOKEN.verdigris),
      soft: read(WASH_TOKEN.soft),
    },
    loads: { sugar: read("--gold"), bricks: read("--coral"), proteins: read("--green") },
    out: read("--coral"),
    back: read("--gold"),
  };
}

export const readBeats = (): Beats => ({
  beat: tokenMs("--dur-beat"),
  stroke: tokenMs("--dur-stroke"),
  sway: tokenMs("--dur-sway"),
  drift: tokenMs("--dur-drift"),
  spin: tokenMs("--dur-spin"),
});

export class SwimPainter {
  private readonly refused = new Set<TroopId>();
  private readonly posers: TripPoser[] = [];
  private readonly cells: Pose[] = [];
  private readonly spot: RoadPlace = { x: 0, y: 0, turn: 0, fit: 1 };
  private tray: Brush | null | undefined = undefined;
  private sharp = 0;
  private px = 0;

  constructor(
    private readonly ink: SwimInk,
    private readonly beats: Beats,
  ) {}

  private stampOf(id: TroopId): Stamp | null {
    const known = STAMPS.made.get(id);
    if (known !== undefined) return known;
    if (this.refused.has(id)) return null;
    const made = bakeStamp(id, this.px, this.ink, this.beats);
    if (made === null) this.refused.add(id);
    else STAMPS.made.set(id, made);
    return made;
  }

  private poserAt(index: number): TripPoser {
    const known = this.posers[index];
    if (known !== undefined) return known;
    const made = new TripPoser(this.beats);
    this.posers.push(made);
    return made;
  }

  private isSeen({ home, frame }: SwimShot, x: number, y: number): boolean {
    const left = home.x + x;
    const top = home.y + y;
    return left > -EDGE && top > -EDGE && left < frame.width + EDGE && top < frame.height + EDGE;
  }

  private dots(ctx: Brush, trail: Trail, way: RoadShift, shot: SwimShot): void {
    const { spot } = this;
    const size = shot.moment.cell / way.road.cell;
    const long = way.road.long * size;
    ctx.fillStyle = trail.isBack ? this.ink.back : this.ink.out;
    ctx.beginPath();
    for (let run = Math.ceil(trail.from / DOT_STEP) * DOT_STEP; run < trail.to; run += DOT_STEP) {
      alongRoad(way.road, run / long, spot);
      spot.x *= size;
      spot.y *= size;
      if (!this.isSeen(shot, spot.x, spot.y)) continue;
      ctx.moveTo(spot.x + DOT_SIZE, spot.y);
      ctx.arc(spot.x, spot.y, DOT_SIZE, 0, FULL);
    }
    ctx.fill();
  }

  private gather(ctx: Brush, scene: SwimScene, ways: readonly RoadShift[], shot: SwimShot): void {
    this.cells.length = 0;
    for (let index = 0; index < scene.trips.length; index += 1) {
      const trip = scene.trips[index];
      const way = ways[index];
      if (trip === undefined || way === undefined) continue;
      const poser = this.poserAt(index);
      poser.pose(scene, trip, way, shot.moment);
      if (poser.count > 0) this.dots(ctx, poser.trail, way, shot);
      for (let one = 0; one < poser.count; one += 1) {
        const pose = poser.poses[one];
        if (pose !== undefined && this.isSeen(shot, pose.x, pose.y)) this.cells.push(pose);
      }
    }
  }

  private readyTray(): Brush | null {
    const wide = COLUMNS * this.px;
    const high = Math.ceil(this.cells.length / COLUMNS) * this.px;
    if (this.tray === undefined) this.tray = spareBoard(wide, high);
    if (this.tray === null) return null;
    const { canvas } = this.tray;
    if (canvas.width < wide) canvas.width = wide;
    if (canvas.height < high) canvas.height = high;
    this.tray.setTransform(1, 0, 0, 1, 0, 0);
    this.tray.globalCompositeOperation = "source-over";
    this.tray.clearRect(0, 0, canvas.width, canvas.height);
    return this.tray;
  }

  private engrave(tray: Brush, pose: Pose, slot: number, { at, isStill }: Moment): void {
    if (pose.who === "bubble") return;
    const stamp = this.stampOf(pose.who);
    if (stamp === null) return;
    const { px } = this;
    const { poses, spins, lasts } = stamp;
    const beat = at / lasts + shift(pose.rank);
    const step = isStill ? 0 : Math.floor((beat - Math.floor(beat)) * POSES);
    const c = Math.cos(pose.turn);
    const s = Math.sin(pose.turn);
    const flip = pose.isFlipped ? -1 : 1;
    const x = ((slot % COLUMNS) + 0.5) * px;
    const y = (Math.floor(slot / COLUMNS) + 0.5) * px;
    tray.setTransform(c, s, -s * flip, c * flip, x, y);
    tray.drawImage(poses, step * px, 0, px, px, -px / 2, -px / 2, px, px);
    const spun = isStill ? 0 : (flip * FULL * at) / this.beats.spin;
    for (const { piece, x: along, y: across } of spins) {
      const a = Math.cos(pose.turn + spun);
      const b = Math.sin(pose.turn + spun);
      const left = x + c * along - s * flip * across;
      const top = y + s * along + c * flip * across;
      tray.setTransform(a, b, -b * flip, a * flip, left, top);
      tray.drawImage(piece, -px / 2 - along, -px / 2 - across);
    }
  }

  private shade(tray: Brush, pose: Pose, slot: number): void {
    if (pose.who === "bubble") return;
    const stamp = this.stampOf(pose.who);
    if (stamp === null) return;
    const { px, sharp } = this;
    const { shade, core } = stamp;
    const c = Math.cos(pose.turn);
    const s = Math.sin(pose.turn);
    const down = pose.isFlipped ? -core.y : core.y;
    const x = (slot % COLUMNS) * px + (core.x * c - down * s) * sharp;
    const y = Math.floor(slot / COLUMNS) * px + (core.x * s + down * c) * sharp;
    tray.drawImage(shade, x, y);
  }

  private fillTray(moment: Moment): Brush | null {
    const { cells } = this;
    const tray = this.readyTray();
    if (tray === null) return null;
    for (let slot = 0; slot < cells.length; slot += 1) {
      const pose = cells[slot];
      if (pose !== undefined) this.engrave(tray, pose, slot, moment);
    }
    tray.setTransform(1, 0, 0, 1, 0, 0);
    tray.globalCompositeOperation = "source-atop";
    for (let slot = 0; slot < cells.length; slot += 1) {
      const pose = cells[slot];
      if (pose !== undefined) this.shade(tray, pose, slot);
    }
    return tray;
  }

  private put(ctx: Brush, tray: Brush | null, pose: Pose, slot: number, moment: Moment): void {
    ctx.globalAlpha = pose.alpha;
    if (pose.who === "bubble") {
      paintBubble(ctx, pose, this.ink, moment.isStill ? 0 : moment.at, this.beats);
    } else if (tray !== null && this.stampOf(pose.who) !== null) {
      const { px, sharp } = this;
      const wide = px / sharp;
      const x = (slot % COLUMNS) * px;
      const y = Math.floor(slot / COLUMNS) * px;
      ctx.drawImage(tray.canvas, x, y, px, px, pose.x - wide / 2, pose.y - wide / 2, wide, wide);
      paintLoad(ctx, pose, this.ink);
    }
    ctx.globalAlpha = 1;
  }

  private resharpen(): void {
    const sharp = sharpness();
    if (sharp === this.sharp) return;
    this.sharp = sharp;
    this.px = Math.ceil(STAMP_PX * sharp);
    this.refused.clear();
    if (STAMPS.px === this.px) return;
    STAMPS.px = this.px;
    STAMPS.made.clear();
  }

  draw(
    board: HTMLCanvasElement | null,
    scene: SwimScene,
    ways: readonly RoadShift[],
    shot: SwimShot,
  ): void {
    const ctx = readyBoard(board, shot.frame);
    if (ctx === null) return;
    this.resharpen();
    const { moment, home, frame } = shot;
    ctx.clearRect(0, 0, frame.width, frame.height);
    ctx.translate(home.x, home.y);
    this.gather(ctx, scene, ways, shot);
    const { cells } = this;
    if (cells.length === 0) return;
    const tray = this.fillTray(moment);
    ctx.fillStyle = this.ink.soft;
    for (const pose of cells) if (pose.isMoving) paintWake(ctx, pose, moment.at, this.beats);
    for (let slot = 0; slot < cells.length; slot += 1) {
      const pose = cells[slot];
      if (pose !== undefined) this.put(ctx, tray, pose, slot, moment);
    }
  }
}
