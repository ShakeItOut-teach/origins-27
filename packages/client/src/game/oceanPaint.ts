import type { CutSide } from "./cutTargets";
import type { NameSpot, NameWords } from "./oceanNames";
import { buttonBoxes, farNames, hitsAny, shownTicks, writtenBox } from "./oceanLabels";
import type { LabelScene, OceanShot, Written } from "./oceanLabels";
import type { Box } from "./mapBoxes";
import { FULL } from "./numbers";
import { cellSize, project, rulerTicks } from "./worldView";
import type { ScreenPoint, WorldCamera, WorldFrame } from "./worldView";
import { tokenValue, waterToken } from "./tokens";

export interface PaintedZone extends NameWords {
  readonly outer: number;
  readonly open: boolean;
}

export interface PaintedDot {
  readonly side: CutSide;
  readonly x: number;
  readonly y: number;
  readonly isProtected?: boolean;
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
  readonly caps: string;
  readonly number: string;
  readonly sides: Readonly<Record<CutSide, string>>;
  readonly film: string;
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
    caps: `600 ${read("--font-size-1")} ${read("--font-caps")}`,
    number: `500 ${read("--font-size-1")} ${read("--font-number")}`,
    sides: { pve: read("--pve-text"), pvp: read("--pvp"), ally: read("--ally-text") },
    film: read("--white"),
  };
}

interface Brush {
  readonly ctx: CanvasRenderingContext2D;
  readonly camera: WorldCamera;
  readonly frame: WorldFrame;
  readonly solid: readonly Box[];
  readonly ink: Ink;
}

const LABEL_HALF = 10;
const LABEL_PAD = 6;
const CAPS_SPACING = "0.96px";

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

const BUBBLE_GAP = 2.5;

function paintBubbles(brush: Brush, dots: readonly PaintedDot[]): void {
  const { ctx, camera, frame, ink } = brush;
  const radius = dotRadius(cellSize(camera, frame)) * 1.25 + BUBBLE_GAP;
  ctx.beginPath();
  for (const dot of dots) {
    if (dot.isProtected !== true) continue;
    const { x, y } = project(camera, frame, dot);
    if (x < -radius || y < -radius || x > frame.width + radius || y > frame.height + radius)
      continue;
    ctx.moveTo(x + radius, y);
    ctx.arc(x, y, radius, 0, FULL);
  }
  ctx.fillStyle = ink.film;
  ctx.globalAlpha = 0.2;
  ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = ink.film;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function paintLabels({ ctx, ink }: Brush, labels: readonly Written[], color: string): void {
  const asName = (): void => {
    ctx.font = ink.caps;
    ctx.letterSpacing = CAPS_SPACING;
  };
  const asFact = (): void => {
    ctx.font = ink.number;
    ctx.letterSpacing = "0px";
  };
  ctx.fillStyle = ink.pill;
  ctx.beginPath();
  const placed = labels.map(({ text, fact, x, y }) => {
    const caps = text.toUpperCase();
    asName();
    const first = ctx.measureText(caps).width;
    asFact();
    const long = first + ctx.measureText(fact).width;
    const from = x - long / 2;
    const [left, wide] = [from - LABEL_PAD, long + 2 * LABEL_PAD];
    ctx.roundRect(left, y - LABEL_HALF, wide, 2 * LABEL_HALF, LABEL_HALF);
    return { caps, fact, first, from, y };
  });
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  for (const { caps, fact, first, from, y } of placed) {
    asFact();
    if (fact !== "") ctx.fillText(fact, from + first, y + 1);
    if (caps === "") continue;
    asName();
    ctx.fillText(caps, from, y + 1);
  }
}

function onScreen(brush: Brush, scene: OceanScene, spots: readonly NameSpot[]): Written[] {
  const { camera, frame } = brush;
  const buttons = buttonBoxes(scene, frame);
  return spots
    .map((spot) => ({ ...spot, ...project(camera, frame, spot) }))
    .filter((name) => {
      const box = writtenBox(name);
      const reach = box.width / 2;
      const isSeen = box.x > -reach && box.x < frame.width + reach;
      return isSeen && box.y > 0 && box.y < frame.height && !hitsAny(box, buttons);
    });
}

function paintNames(brush: Brush, scene: OceanScene): readonly Written[] {
  const { ink } = brush;
  const zones = scene.names === null ? farNames(scene, brush) : onScreen(brush, scene, scene.names);
  const waters = onScreen(brush, scene, scene.waterNames);
  for (const name of zones) paintLabels(brush, [name], ink.text);
  for (const name of waters) paintLabels(brush, [name], ink.sides.pve);
  return [...zones, ...waters];
}

function paintRuler(brush: Brush, scene: OceanScene, names: readonly Written[]): void {
  paintLabels(brush, shownTicks(scene, brush, names), brush.ink.soft);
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
  const front = { ...brush, ctx: edges };
  edges.clearRect(0, 0, shot.frame.width, shot.frame.height);
  const board = scene.names === null ? brush : front;
  paintDots(board, scene.dots);
  paintBubbles(board, scene.dots);
  const names = paintNames(brush, scene);
  paintRuler(front, scene, names);
  return names;
}
