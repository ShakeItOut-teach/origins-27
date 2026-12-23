import type { CutSide } from "./cutTargets";
import type { NameSpot } from "./oceanNames";
import { cellSize, labelSpot, project, rulerTicks } from "./worldView";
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

export interface OceanScene {
  readonly zones: readonly PaintedZone[];
  readonly dots: readonly PaintedDot[];
  readonly faint: readonly PaintedDot[];
  readonly waters: readonly { readonly x: number; readonly y: number; readonly radius: number }[];
  readonly names: readonly NameSpot[] | null;
  readonly waterNames: readonly NameSpot[];
  readonly column: (value: number) => string;
  readonly row: (value: number) => string;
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
  readonly ink: Ink;
}

const FULL = 2 * Math.PI;
const RULER_TOP = 12;
const RULER_LEFT = 6;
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

function paintDot(brush: Brush, dot: PaintedDot, radius: number): void {
  const { ctx, camera, frame, ink } = brush;
  const { x, y } = project(camera, frame, dot);
  if (x < -radius || y < -radius || x > frame.width + radius || y > frame.height + radius) return;
  ctx.beginPath();
  if (dot.side === "pvp") {
    const reach = radius * 1.25;
    ctx.moveTo(x, y - reach);
    ctx.lineTo(x + reach, y);
    ctx.lineTo(x, y + reach);
    ctx.lineTo(x - reach, y);
    ctx.closePath();
  } else {
    ctx.arc(x, y, radius, 0, FULL);
  }
  if (dot.side === "ally") {
    ctx.strokeStyle = ink.sides.ally;
    ctx.lineWidth = Math.max(1.5, radius / 2);
    ctx.stroke();
    return;
  }
  ctx.fillStyle = ink.sides[dot.side];
  ctx.fill();
}

function paintDots(brush: Brush, scene: OceanScene): void {
  const cell = cellSize(brush.camera, brush.frame);
  const radius = Math.max(1.8, Math.min(5, cell * 0.3));
  brush.ctx.globalAlpha = 0.3;
  for (const dot of scene.faint) paintDot(brush, dot, radius);
  brush.ctx.globalAlpha = 1;
  for (const dot of scene.dots) paintDot(brush, dot, radius);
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

function paintSpots(brush: Brush, spots: readonly NameSpot[], tint: Tint): void {
  const { camera, frame } = brush;
  for (const spot of spots) {
    const at = project(camera, frame, spot);
    const reach = spot.text.length * LABEL_HALF;
    if (at.x < -reach || at.x > frame.width + reach || at.y < 0 || at.y > frame.height) continue;
    paintLabel(brush, spot.text, at, tint);
  }
}

function paintFarNames(brush: Brush, scene: OceanScene, tint: Tint): void {
  const { ctx, camera, frame } = brush;
  for (const zone of scene.zones) {
    if (zone.label === "") continue;
    const spot = labelSpot(camera, frame, zone.outer);
    if (spot.x < 0 || spot.x > frame.width) continue;
    if (spot.y < 3 * LABEL_HALF || spot.y > frame.height) continue;
    const half = ctx.measureText(zone.label).width / 2 + 60;
    const x = Math.max(half, Math.min(frame.width - half, spot.x));
    paintLabel(brush, zone.label, { x, y: spot.y }, tint);
  }
}

function paintNames(brush: Brush, scene: OceanScene): void {
  const { ctx, ink } = brush;
  ctx.font = ink.caps;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const tint = { text: ink.text, pill: ink.pill };
  if (scene.names === null) paintFarNames(brush, scene, tint);
  else paintSpots(brush, scene.names, tint);
  paintSpots(brush, scene.waterNames, { text: ink.sides.pve, pill: ink.pill });
}

function paintRuler(brush: Brush, scene: OceanScene): void {
  const { ctx, camera, frame, ink } = brush;
  const { columns, rows } = rulerTicks(camera, frame);
  const tint = { text: ink.soft, pill: ink.panel };
  ctx.font = ink.number;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  for (const { value, at } of columns) {
    if (at < 48 || at > frame.width - 78) continue;
    paintLabel(brush, scene.column(value), { x: at, y: RULER_TOP }, tint);
  }
  for (const { value, at } of rows) {
    if (at < 32 || at > frame.height - 124) continue;
    const text = scene.row(value);
    const wide = ctx.measureText(text).width + 12;
    paintLabel(brush, text, { x: RULER_LEFT + wide / 2, y: at }, tint);
  }
}

export function paintOcean(
  ctx: CanvasRenderingContext2D,
  camera: WorldCamera,
  frame: WorldFrame,
  scene: OceanScene,
  ink: Ink,
): void {
  const brush = { ctx, camera, frame, ink };
  paintWater(brush, scene);
  paintGrid(brush);
  paintZones(brush, scene);
  paintDots(brush, scene);
  paintNames(brush, scene);
}

export function paintEdges(
  ctx: CanvasRenderingContext2D,
  camera: WorldCamera,
  frame: WorldFrame,
  scene: OceanScene,
  ink: Ink,
): void {
  ctx.clearRect(0, 0, frame.width, frame.height);
  paintRuler({ ctx, camera, frame, ink }, scene);
}
