import type { WorldFrame } from "./worldView";

export const sharpness = (): number => Math.min(2, globalThis.devicePixelRatio);

export function readyBoard(
  board: HTMLCanvasElement | null,
  size: WorldFrame,
): CanvasRenderingContext2D | null {
  const ctx = board?.getContext("2d") ?? null;
  if (ctx === null || size.width === 0) return null;
  const sharp = sharpness();
  const wide = Math.round(size.width * sharp);
  const high = Math.round(size.height * sharp);
  if (ctx.canvas.width !== wide) ctx.canvas.width = wide;
  if (ctx.canvas.height !== high) ctx.canvas.height = high;
  ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
  return ctx;
}
