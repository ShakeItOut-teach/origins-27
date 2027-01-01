import type { Pen } from "./pen";

export function drawHalo(
  g: Pen,
  { x, y, base }: { readonly x: number; readonly y: number; readonly base: number },
  color: number,
  alpha: number,
): void {
  for (let step = 0; step < 10; step++) {
    g.circle(x, y, base * (1.9 - step * 0.08)).fill({ color, alpha });
  }
}
