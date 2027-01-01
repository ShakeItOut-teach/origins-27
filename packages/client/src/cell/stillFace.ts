import { describeCreature } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TraitId } from "@o27/data";
import { drawScene, makeDecor } from "./draw";
import type { Scene } from "./draw";
import { canvasPen } from "./pen";
import { LENS_IN_ORGANELLES, cellZone } from "./reach";

const MOMENT = 1.1;
const FILL = 0.94;
const SHARPEST = 3;
const SIZES = {
  icon: { side: 40, drawn: 80, grains: 0 },
  case: { side: 60, drawn: 110, grains: 0 },
  big: { side: 140, drawn: 230, grains: 200 },
} as const;
const TOO_FINE: ReadonlySet<TraitId> = new Set([
  "longCilia",
  "darts",
  "swarm",
  "whip",
  "buds",
  "cyst",
  "thickWall",
]);

export type FaceSize = keyof typeof SIZES;

export function faceScene(state: PlayerState, size: FaceSize): Scene {
  const { seed, organelles } = state;
  const creature = describeCreature(state);
  const whole = { seed, creature, organelles, building: null, researching: false, bare: true };
  if (size === "big") return whole;
  const traits = creature.traits.filter((trait) => !TOO_FINE.has(trait));
  return {
    ...whole,
    creature: { ...creature, traits },
    organelles: { ...organelles, cilia: 0, wall: 0 },
  };
}

export function faceFrame(scene: Scene): { x: number; y: number; side: number } {
  const zone = cellZone(scene);
  const left = Math.min(...zone.map(({ x, r }) => x - r));
  const right = Math.max(...zone.map(({ x, r }) => x + r));
  const top = Math.min(...zone.map(({ y, r }) => y - r));
  const bottom = Math.max(...zone.map(({ y, r }) => y + r));
  return {
    x: (left + right) / 2,
    y: (top + bottom) / 2,
    side: Math.max(right - left, bottom - top) / FILL,
  };
}

export function paintFace(board: HTMLCanvasElement, scene: Scene, size: FaceSize): void {
  const { side, drawn, grains } = SIZES[size];
  const wide = Math.round(side * Math.min(SHARPEST, globalThis.devicePixelRatio));
  board.width = wide;
  board.height = wide;
  const ctx = board.getContext("2d");
  if (ctx === null) throw new Error("pas de toile pour la cellule");
  const frame = faceFrame(scene);
  const unit = drawn / frame.side;
  const lens = unit * LENS_IN_ORGANELLES;
  ctx.scale(wide / drawn, wide / drawn);
  ctx.translate((drawn - lens) / 2 - frame.x * unit, (drawn - lens) / 2 - frame.y * unit);
  const all = makeDecor(scene.seed);
  const decor = { ...all, motes: [], grains: all.grains.slice(0, grains) };
  drawScene(canvasPen(ctx), lens, lens, MOMENT, 0, scene, decor, [], 0);
}
