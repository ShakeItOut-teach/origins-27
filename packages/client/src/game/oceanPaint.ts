import type { CutSide } from "./cutTargets";
import type { NameSpot } from "./oceanNames";
import { farNames, shownTicks } from "./oceanLabels";
import type { LabelScene, OceanShot, Written } from "./oceanLabels";
import type { Box } from "./mapBoxes";
import { cellSize, project, rulerTicks } from "./worldView";
import type { ScreenPoint, WorldCamera, WorldFrame } from "./worldView";
import { tokenValue, waterToken } from "./tokens";

export interface PaintedZone {
  readonly outer: number;
  readonly open: boolean;
  readonly label: string;
}

export interface PaintedDot {
  readonly side: CutSide;
  readonly x: number;
  readonly y: number;
}

export interface OceanScene extends LabelScene {
  readonly zones: readonly PaintedZone[];
  readonly dots: readonly PaintedDot[];
  readonly faint: readonly PaintedDot[];
  readonly waters: readonly { readonly x: number; readonly y: number; readonly radius: number }[];
  readonly names: readonly NameSpot[] | null;
  readonly waterNames: readonly NameSpot[];
}

export interface Ink {
  readonly night: string;
  readonly waters: readonly string[];
  readonly line: string;
  readonly soft: string;
  readonly text: string;
  readonly pill: string;
  readonly panel: string;
  readonly caps: string;
  readonly number: string;
  readonly sides: Readonly<Record<CutSide, string>>;
}

export function readInk(zones: number): Ink {
  const read = (name: string): string => tokenValue(name).trim();
  return {
    night: read("--night"),
    waters: Array.from({ length: zones }, (_, zone) => read(waterToken(zone))),
    line: read("--edge"),
    soft: read("--text-soft"),
    text: read("--text"),
    pill: read("--cut-pill"),
    panel: read("--panel"),
    caps: `600 ${read("--font-size-1")} ${read("--font-caps")}`,
    number: `500 ${read("--font-size-1")} ${read("--font-number")}`,
    sides: { pve: read("--pve-text"), pvp: read("--pvp"), ally: read("--ally-text") },
  };
}

interface Brush {
  readonly ctx: CanvasRenderingContext2D;
  readonly camera: WorldCamera;
  readonly frame: WorldFrame;
  readonly solid: readonly Box[];
  readonly ink: Ink;
}

const FULL = 2 * Math.PI;
const LABEL_HALF = 10;

function disc(brush: Brush, spot: ScreenPoint, radius: number): void {
  brush.ctx.beginPath();
  brush.ctx.arc(spot.x, spot.y, radius, 0, FULL);
}

function paintWater(brush: Brush, scene: OceanScene): void {
  const { ctx, camera, frame, ink } = brush;
  ctx.fillStyle = ink.night;
  ctx.fillRect(0, 0, frame.width, frame.height);
  const center = project(camera, frame, { x: 0, y: 0 });
  const cell = cellSize(camera, frame);
  for (const [zone, { outer }] of scene.zones.entries()) {
    ctx.fillStyle = ink.waters[zone] ?? ink.night;
    disc(brush, center, outer * cell);
    ctx.fill();
  }
  ctx.fillStyle = ink.sides.pve;
  ctx.globalAlpha = 0.12;
  for (const water of scene.waters) {
    disc(brush, project(camera, frame, water), water.radius * cell);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function paintGrid(brush: Brush): void {
  const { ctx, camera, frame, ink } = brush;
  const { columns, rows } = rulerTicks(camera, frame);
  ctx.strokeStyle = ink.line;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const { at } of columns) {
    ctx.moveTo(Math.round(at) + 0.5, 0);
    ctx.lineTo(Math.round(at) + 0.5, frame.height);
  }
  for (const { at } of rows) {
    ctx.moveTo(0, Math.round(at) + 0.5);
    ctx.lineTo(frame.width, Math.round(at) + 0.5);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function paintZones(brush: Brush, scene: OceanScene): void {
  const { ctx, camera, frame, ink } = brush;
  const center = project(camera, frame, { x: 0, y: 0 });
  const cell = cellSize(camera, frame);
  ctx.strokeStyle = ink.soft;
  ctx.lineWidth = 1.5;
  for (const zone of scene.zones) {
    ctx.setLineDash(zone.open ? [] : [6, 6]);
    disc(brush, center, zone.outer * cell);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

const SIDES: readonly CutSide[] = ["pve", "pvp", "ally"];

function traceSide(brush: Brush, dots: readonly PaintedDot[], side: CutSide, cell: number): void {
  const { ctx, camera, frame } = brush;
  const radius = dotRadius(cell);
  const [left, top] = [frame.width / 2 - camera.x * cell, frame.height / 2 - camera.y * cell];
  ctx.beginPath();
  for (const dot of dots) {
    if (dot.side !== side) continue;
    const [x, y] = [left + dot.x * cell, top + dot.y * cell];
    if (x < -radius || y < -radius || x > frame.width + radius || y > frame.height + radius)
      continue;
    if (side === "pvp") {
      const reach = radius * 1.25;
      ctx.moveTo(x, y - reach);
      ctx.lineTo(x + reach, y);
      ctx.lineTo(x, y + reach);
      ctx.lineTo(x - reach, y);
      ctx.closePath();
    } else {
      ctx.moveTo(x + radius, y);
      ctx.arc(x, y, radius, 0, FULL);
    }
  }
}

const dotRadius = (cell: number): number => Math.max(1.8, Math.min(5, cell * 0.3));

function paintDots(brush: Brush, dots: readonly PaintedDot[]): void {
  const { ctx, ink } = brush;
  const cell = cellSize(brush.camera, brush.frame);
  for (const side of SIDES) {
    traceSide(brush, dots, side, cell);
    if (side === "ally") {
      ctx.strokeStyle = ink.sides.ally;
      ctx.lineWidth = Math.max(1.5, dotRadius(cell) / 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = ink.sides[side];
      ctx.fill();
    }
  }
}

interface Tint {
  readonly text: string;
  readonly pill: string;
}

function paintLabel(brush: Brush, text: string, at: ScreenPoint, tint: Tint): void {
  const { ctx } = brush;
  const wide = ctx.measureText(text).width + 12;
  ctx.fillStyle = tint.pill;
  ctx.beginPath();
  ctx.roundRect(at.x - wide / 2, at.y - LABEL_HALF, wide, 2 * LABEL_HALF, LABEL_HALF);
  ctx.fill();
  ctx.fillStyle = tint.text;
  ctx.fillText(text, at.x, at.y + 1);
}

function onScreen(brush: Brush, spots: readonly NameSpot[]): Written[] {
  const { camera, frame } = brush;
  return spots
    .map((spot) => ({ text: spot.text, ...project(camera, frame, spot) }))
    .filter(({ text, x, y }) => {
      const reach = text.length * LABEL_HALF;
      return x > -reach && x < frame.width + reach && y > 0 && y < frame.height;
    });
}

function paintNames(brush: Brush, scene: OceanScene): readonly Written[] {
  const { ctx, ink } = brush;
  ctx.font = ink.caps;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const zones = scene.names === null ? farNames(scene, brush) : onScreen(brush, scene.names);
  const waters = onScreen(brush, scene.waterNames);
  for (const name of zones) paintLabel(brush, name.text, name, { text: ink.text, pill: ink.pill });
  for (const name of waters)
    paintLabel(brush, name.text, name, { text: ink.sides.pve, pill: ink.pill });
  return [...zones, ...waters];
}

function paintRuler(brush: Brush, scene: OceanScene, names: readonly Written[]): void {
  const { ctx, ink } = brush;
  ctx.font = ink.number;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  for (const tick of shownTicks(scene, brush, names))
    paintLabel(brush, tick.text, tick, { text: ink.soft, pill: ink.panel });
}

export interface OceanSheets {
  readonly water: CanvasRenderingContext2D;
  readonly edges: CanvasRenderingContext2D;
}

export function paintOcean(
  { water, edges }: OceanSheets,
  shot: OceanShot,
  scene: OceanScene,
  ink: Ink,
): readonly Written[] {
  const brush = { ...shot, ctx: water, ink };
  paintWater(brush, scene);
  paintGrid(brush);
  paintZones(brush, scene);
  water.globalAlpha = 0.3;
  paintDots(brush, scene.faint);
  water.globalAlpha = 1;
  paintDots(brush, scene.dots);
  const names = paintNames(brush, scene);
  edges.clearRect(0, 0, shot.frame.width, shot.frame.height);
  paintRuler({ ...brush, ctx: edges }, scene, names);
  return names;
}
