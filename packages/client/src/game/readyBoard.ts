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

export function spareBoard(width: number, height: number): CanvasRenderingContext2D {
  const ctx = Object.assign(document.createElement("canvas"), { width, height }).getContext("2d");
  if (ctx === null) throw new Error("no 2d context");
  return ctx;
}
