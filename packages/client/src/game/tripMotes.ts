import type { ResourceId } from "@o27/data";
import { FULL } from "./numbers";
import { shift } from "./tripGait";
import type { Beats } from "./tripGait";
import type { Pose } from "./tripPose";

export interface MoteInk {
  readonly line: string;
  readonly paper: string;
  readonly night: string;
  readonly soft: string;
  readonly cell: string;
  readonly loads: Readonly<Record<ResourceId, string>>;
}

type Brush = CanvasRenderingContext2D;

const BUBBLE = 11;
const HAIRS = 22;
const GRAIN = 4;
const SMALL_GRAIN = 3.6;
const HEAP = [
  { x: -3.4, y: 1.8 },
  { x: 3.6, y: 2.2 },
  { x: 0.2, y: -4 },
] as const;
const BEAD = 2.4;
const BEADS = [
  { x: -4, y: 3.4 },
  { x: 0, y: 0 },
  { x: 4, y: -3.4 },
] as const;
const ONE = [{ x: 0, y: 0 }] as const;
const TRAIL = 3;
const WAKE = 17;
const LOAD_FRONT = 11;
const LOAD_BACK = -13;

interface Grain {
  x: number;
  y: number;
  size: number;
}

const grain: Grain = { x: 0, y: 0, size: GRAIN };

function paintGrain(ctx: Brush, load: ResourceId, ink: MoteInk): void {
  const { x, y, size } = grain;
  ctx.beginPath();
  if (load === "sugar") {
    for (let side = 0; side < 6; side += 1) {
      const turn = (side * FULL) / 6;
      ctx.lineTo(x + size * Math.sin(turn), y - size * Math.cos(turn));
    }
  } else if (load === "bricks") ctx.rect(x - size, y - size * 0.62, size * 2, size * 1.24);
  else ctx.arc(x, y, size * 0.92, 0, FULL);
  ctx.closePath();
  ctx.fillStyle = ink.loads[load];
  ctx.strokeStyle = ink.night;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fill();
}

export function paintLoad(ctx: Brush, pose: Pose, ink: MoteInk): void {
  if (pose.load === null) return;
  const off = pose.isPushing ? LOAD_FRONT : LOAD_BACK;
  const isBeaded = pose.load === "proteins";
  grain.size = isBeaded ? BEAD : GRAIN;
  for (const from of isBeaded ? BEADS : ONE) {
    grain.x = pose.x + Math.cos(pose.turn) * off + from.x;
    grain.y = pose.y + Math.sin(pose.turn) * off + from.y;
    paintGrain(ctx, pose.load, ink);
  }
}

export function paintWake(ctx: Brush, pose: Pose, at: number, { stroke }: Beats): void {
  const c = Math.cos(pose.turn);
  const s = Math.sin(pose.turn);
  for (let bubble = 0; bubble < TRAIL; bubble += 1) {
    const past = at / stroke + bubble / TRAIL + shift(pose.rank + 40);
    const age = past - Math.floor(past);
    const back = 15 + age * WAKE;
    const side = (shift(pose.rank * 7 + bubble) - 0.5) * 9 * (0.4 + age);
    ctx.globalAlpha = pose.alpha * 0.5 * (1 - age) * Math.min(1, age * 6);
    ctx.beginPath();
    ctx.arc(
      pose.x - c * back - s * side,
      pose.y - s * back + c * side,
      1.5 * (1 - age * 0.4),
      0,
      FULL,
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function paintBubble(ctx: Brush, pose: Pose, ink: MoteInk, at: number, beats: Beats): void {
  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.rotate(pose.turn);
  ctx.scale(1, 0.93 + 0.07 * Math.sin((FULL * at) / beats.sway));
  ctx.strokeStyle = ink.soft;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let hair = 0; hair < HAIRS; hair += 1) {
    const turn = ((hair + 0.5) / HAIRS) * FULL;
    const beat = 0.55 * Math.sin((FULL * at) / beats.stroke - Math.abs(turn - Math.PI) * 2.6);
    const bend = turn + (turn < Math.PI ? 1 : -1) * (0.8 + beat);
    const x = Math.cos(turn) * BUBBLE;
    const y = Math.sin(turn) * BUBBLE;
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x * 1.24,
      y * 1.24,
      x + Math.cos(bend) * BUBBLE * 0.44,
      y + Math.sin(bend) * BUBBLE * 0.44,
    );
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, BUBBLE, 0, FULL);
  ctx.fillStyle = ink.paper;
  ctx.fill();
  ctx.fillStyle = ink.cell;
  ctx.fill();
  ctx.strokeStyle = ink.line;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
  if (pose.load === null) return;
  for (const from of HEAP) {
    grain.x = pose.x + from.x;
    grain.y = pose.y + from.y;
    grain.size = SMALL_GRAIN;
    paintGrain(ctx, pose.load, ink);
  }
}
