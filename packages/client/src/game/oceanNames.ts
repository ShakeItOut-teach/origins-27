import { overlaps } from "./mapBoxes";
import type { Box } from "./mapBoxes";

export interface NameSpot {
  readonly text: string;
  readonly x: number;
  readonly y: number;
}

interface Circle {
  readonly outer: number;
  readonly label: string;
}

interface Water {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

const APART_PX = 320;
const TRIES = [0, 0.1, -0.1, 0.2, -0.2, 0.3, -0.3] as const;
const WATER_TRIES = [0, 0.3, -0.3, 0.6, -0.6] as const;
const HIGH = 24;
const LETTER_PX = 7.2;
const PAD = 16;
const TOP = -Math.PI / 2;

export const nameBox = (text: string, x: number, y: number): Box => ({
  x,
  y,
  width: text.length * LETTER_PX + PAD,
  height: HIGH,
});

export function circleNames(
  circles: readonly Circle[],
  cell: number,
  isFree: (box: Box) => boolean,
): NameSpot[] {
  const written: Box[] = [];
  return circles
    .filter((circle) => circle.label !== "")
    .flatMap((circle) => {
      const reach = circle.outer * cell;
      const count = Math.max(1, Math.floor((2 * Math.PI * reach) / APART_PX));
      const step = (2 * Math.PI) / count;
      return Array.from({ length: count }, (_, index) => {
        for (const shift of TRIES) {
          const angle = TOP + (index + shift) * step;
          const at = { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach };
          const box = nameBox(circle.label, at.x, at.y);
          if (isFree(box) && !written.some((other) => overlaps(box, other))) {
            written.push(box);
            return { text: circle.label, x: at.x / cell, y: at.y / cell };
          }
        }
        return null;
      }).filter((spot) => spot !== null);
    });
}

export function waterNames(
  waters: readonly Water[],
  text: string,
  cell: number,
  isFree: (box: Box) => boolean,
): NameSpot[] {
  return waters.flatMap((water) => {
    const shift = WATER_TRIES.find((part) =>
      isFree(nameBox(text, water.x * cell, (water.y + part * water.radius) * cell)),
    );
    return shift === undefined ? [] : [{ text, x: water.x, y: water.y + shift * water.radius }];
  });
}
