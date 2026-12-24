import type { TroopId } from "@o27/data";
import { engrave, GRAVING, hatchPath } from "./engrave";
import type { Engraved, EngravedBody, Layer, Wash } from "./engrave";
import { troopLook } from "./glyphsTroops";
import type { GlyphPart, Loco, Motion, TroopLook } from "./glyphsTroops";
import { frac, FULL } from "./numbers";
import { spareBoard } from "./readyBoard";
import type { Beats } from "./tripGait";

export interface StampInk {
  readonly line: string;
  readonly paper: string;
  readonly washes: Readonly<Record<Wash, string>>;
}

interface Spin {
  readonly piece: CanvasImageSource;
  readonly x: number;
  readonly y: number;
}

export interface Stamp {
  readonly poses: CanvasImageSource;
  readonly spins: readonly Spin[];
  readonly shade: CanvasImageSource;
  readonly lasts: number;
  readonly core: { readonly x: number; readonly y: number };
}

export const POSES = 16;
export const CELL_PX = 29;
const GRID = 48;
const MARGIN = 12;
const BOX = GRID + 2 * MARGIN;
export const STAMP_PX = (CELL_PX * BOX) / GRID;
const MIDDLE = GRID / 2;

const DEFAULT_SHADE = { from: 52, cross: 66 } as const;

const BEAT: Readonly<Record<Loco, keyof Beats>> = {
  fouet: "stroke",
  ondule: "stroke",
  marche: "stroke",
  rampe: "sway",
  bonds: "sway",
  cils: "beat",
  derive: "drift",
};

export const MOTION_BEAT: Readonly<Record<Motion, keyof Beats>> = {
  beat: "beat",
  whip: "stroke",
  tail: "stroke",
  legA: "stroke",
  legB: "stroke",
  ripple: "stroke",
  sway: "sway",
  kick: "sway",
  spin: "spin",
};

type Brush = CanvasRenderingContext2D;

function paintBody(ctx: Brush, layer: EngravedBody, ink: StampInk): void {
  const path = new Path2D(layer.d);
  const rule = layer.holed === true ? "evenodd" : "nonzero";
  if (layer.open !== true) {
    ctx.fillStyle = ink.paper;
    ctx.fill(path, rule);
    if (layer.wash !== undefined) {
      ctx.globalAlpha = GRAVING.washAlpha;
      ctx.fillStyle = ink.washes[layer.wash];
      ctx.fill(path, rule);
      ctx.globalAlpha = 1;
    }
    if (layer.stippleD !== "") {
      ctx.save();
      ctx.clip(path, rule);
      ctx.lineWidth = GRAVING.stipple;
      ctx.stroke(new Path2D(layer.stippleD));
      ctx.restore();
    }
  }
  ctx.lineWidth = layer.line ?? GRAVING.outline;
  ctx.stroke(path);
}

function paintLayer(ctx: Brush, layer: Engraved, ink: StampInk): void {
  ctx.strokeStyle = ink.line;
  if (layer.kind === "body") {
    paintBody(ctx, layer, ink);
    return;
  }
  const path = new Path2D(layer.d);
  if (layer.fill !== undefined) {
    ctx.fillStyle = layer.fill === "ink" ? ink.line : ink.paper;
    ctx.fill(path);
  }
  if (layer.width === 0) return;
  if (layer.tone !== undefined) ctx.strokeStyle = ink.washes[layer.tone];
  ctx.lineWidth = layer.width;
  ctx.setLineDash(layer.dash?.split(" ").map(Number) ?? []);
  ctx.stroke(path);
  ctx.setLineDash([]);
}

interface Wave {
  readonly shift: number;
  readonly squeeze: number;
}

const wave = (shift: number, squeeze = 1): Wave => ({ shift, squeeze });

function bodyWave(loco: Loco, beat: number): ((x: number) => Wave) | null {
  const turn = (part: number): number => Math.sin(FULL * (beat + part));
  switch (loco) {
    case "ondule":
      return (x) => wave(turn(x / 40) * 3.4);
    case "fouet":
      return (x) => wave(turn(x / 60) * 0.9);
    case "rampe":
      return (x) => wave(0, 0.86 + 0.14 * turn(-x / 60));
    case "bonds":
      return (x) => wave(0, 0.93 + 0.07 * turn(0.25 - x / 90));
    case "derive":
      return (x) => wave(turn(x / 70) * 1.2, 0.95 + 0.05 * turn(0));
    case "cils":
    case "marche":
      return null;
  }
}

function ripple(to: Brush, from: Brush, at: (x: number) => Wave): void {
  const px = from.canvas.width;
  const step = Math.max(1, Math.round(px / GRID));
  for (let x = 0; x < px; x += step) {
    const { shift, squeeze } = at((x / px) * BOX - MARGIN);
    const high = px * squeeze;
    const top = (px - high) / 2 + (shift * px) / BOX;
    to.drawImage(from.canvas, x, 0, step + 1, px, x, top, step + 1, high);
  }
}

function kick(beat: number): number {
  return beat > 0.55 && beat < 0.8 ? -0.5 * Math.sin(((beat - 0.55) / 0.25) * Math.PI) : 0;
}

function turnOf(motion: Motion, beat: number): number {
  const swing = Math.sin(FULL * beat);
  switch (motion) {
    case "beat":
      return 0.22 * swing;
    case "sway":
      return 0.16 * swing;
    case "legA":
      return 0.36 * swing;
    case "legB":
      return -0.36 * swing;
    case "kick":
      return kick(beat);
    case "whip":
    case "tail":
    case "ripple":
    case "spin":
      return 0;
  }
}

interface Piece extends GlyphPart {
  readonly own: Brush;
  readonly often: number;
}

function posePiece(to: Brush, { own, motion, origin, often }: Piece, whole: number): void {
  const beat = frac(whole * often);
  if (motion === undefined || origin === undefined) {
    to.drawImage(own.canvas, 0, 0);
    return;
  }
  const [x, y] = origin;
  if (motion === "whip" || motion === "tail") {
    ripple(to, own, (column) => {
      const far = Math.abs(column - x);
      return wave(Math.sin(FULL * (beat - far / 15)) * Math.min(1, far / 9) * 3.2);
    });
    return;
  }
  const unit = own.canvas.width / BOX;
  const [left, top] = [(x + MARGIN) * unit, (y + MARGIN) * unit];
  const slide = motion === "ripple" ? 1.6 * Math.sin(FULL * beat) * unit : 0;
  to.save();
  to.translate(left + slide, top);
  to.rotate(turnOf(motion, beat));
  to.drawImage(own.canvas, -left, -top);
  to.restore();
}

function onGrid(ctx: Brush): Brush {
  const unit = ctx.canvas.height / BOX;
  ctx.setTransform(unit, 0, 0, unit, MARGIN * unit, MARGIN * unit);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  return ctx;
}

export function shadeOf(layers: readonly Layer[]): {
  readonly core: { readonly x: number; readonly y: number };
  readonly from: number;
  readonly cross?: number;
} {
  let core = { x: MIDDLE, y: MIDDLE };
  let hatch: { readonly from: number; readonly cross?: number } = DEFAULT_SHADE;
  let most = 0;
  for (const layer of layers) {
    if (layer.kind !== "body" || layer.box === undefined || layer.hatch === undefined) continue;
    const [x0, y0, x1, y1] = layer.box;
    const size = (x1 - x0) * (y1 - y0);
    if (size <= most) continue;
    most = size;
    core = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
    hatch = layer.hatch;
  }
  const lift = GRID - core.x - core.y;
  return {
    core: { x: core.x - MIDDLE, y: core.y - MIDDLE },
    from: hatch.from + lift,
    ...(hatch.cross === undefined ? {} : { cross: hatch.cross + lift }),
  };
}

function lastsOf({ loco, parts }: TroopLook, beats: Beats): number {
  const first = parts.find(({ motion }) => motion !== undefined)?.motion;
  const isStiff = bodyWave(loco, 0) === null;
  return beats[isStiff && first !== undefined ? MOTION_BEAT[first] : BEAT[loco]];
}

function piecesOf(look: TroopLook, px: number, ink: StampInk, beats: Beats): Piece[] | null {
  const engraved = engrave(look.name, look.layers);
  const lasts = lastsOf(look, beats);
  const pieces: Piece[] = [];
  let at = 0;
  for (const part of look.parts) {
    const own = spareBoard(px, px);
    if (own === null) return null;
    onGrid(own);
    for (const layer of engraved.slice(at, at + part.count)) paintLayer(own, layer, ink);
    at += part.count;
    const turn = part.motion === undefined ? lasts : beats[MOTION_BEAT[part.motion]];
    pieces.push({ ...part, own, often: Math.max(1, Math.round(lasts / turn)) });
  }
  return pieces;
}

function spinOf({ own, origin = [MIDDLE, MIDDLE] }: Piece): Spin {
  const unit = own.canvas.width / BOX;
  return {
    piece: own.canvas,
    x: (origin[0] - MIDDLE) * unit,
    y: (origin[1] - MIDDLE) * unit,
  };
}

export function bakeStamp(id: TroopId, px: number, ink: StampInk, beats: Beats): Stamp | null {
  const look = troopLook(id);
  const pieces = piecesOf(look, px, ink, beats);
  const sheet = spareBoard(px * POSES, px);
  const [whole, bent, shade] = [spareBoard(px, px), spareBoard(px, px), spareBoard(px, px)];
  if (pieces === null || sheet === null || whole === null || bent === null || shade === null) {
    return null;
  }
  const posed = pieces.filter(({ motion }) => motion !== "spin");
  for (let pose = 0; pose < POSES; pose += 1) {
    const beat = pose / POSES;
    whole.clearRect(0, 0, px, px);
    for (const piece of posed) posePiece(whole, piece, beat);
    const bend = bodyWave(look.loco, beat);
    bent.clearRect(0, 0, px, px);
    if (bend !== null) ripple(bent, whole, bend);
    sheet.drawImage(bend === null ? whole.canvas : bent.canvas, pose * px, 0);
  }
  const { core, from, cross } = shadeOf(look.layers);
  onGrid(shade);
  shade.strokeStyle = ink.line;
  shade.globalAlpha = GRAVING.hatchAlpha;
  shade.lineWidth = GRAVING.hatch;
  shade.stroke(new Path2D(hatchPath(from, cross)));
  const unit = CELL_PX / GRID;
  return {
    poses: sheet.canvas,
    shade: shade.canvas,
    spins: pieces.filter(({ motion }) => motion === "spin").map(spinOf),
    lasts: lastsOf(look, beats),
    core: { x: core.x * unit, y: core.y * unit },
  };
}
