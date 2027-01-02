import { drawScene, makeDecor } from "./draw";
import type { Scene } from "./draw";
import { canvasPen } from "./pen";
import { cellBase, cellReach } from "./reach";

const MOMENT = 1.1;
const FILL = 0.455;
const WIDEST = 1.2;
const SHARPEST = 3;
const SIZES = {
  big: { side: 132, drawn: 240, grains: 240 },
  case: { side: 87, drawn: 160, grains: 120 },
  icon: { side: 59, drawn: 104, grains: 50 },
} as const;

export type StillSize = keyof typeof SIZES;

export function stillZoom(scene: Scene): number {
  return FILL / (cellBase(scene.creature.size) * Math.min(WIDEST, cellReach(scene)));
}

export function paintStill(board: HTMLCanvasElement, scene: Scene, size: StillSize): void {
  const ctx = board.getContext("2d");
  if (ctx === null) throw new Error("pas de toile pour la cellule");
  const { side, drawn, grains } = SIZES[size];
  const wide = Math.round(side * Math.min(SHARPEST, globalThis.devicePixelRatio));
  board.width = wide;
  board.height = wide;
  const space = drawn * stillZoom(scene);
  ctx.scale(wide / drawn, wide / drawn);
  ctx.translate((drawn - space) / 2, (drawn - space) / 2);
  const all = makeDecor(scene.seed);
  const decor = { ...all, motes: [], grains: all.grains.slice(0, grains) };
  drawScene(canvasPen(ctx), space, space, MOMENT, 0, scene, decor, [], 0);
}
