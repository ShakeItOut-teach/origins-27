import { BALANCE } from "@o27/data";
import type { Point } from "./world";

export function farEnough(one: Point, other: Point): boolean {
  const { clearance } = BALANCE.ocean.move;
  return (one.x - other.x) ** 2 + (one.y - other.y) ** 2 >= clearance * clearance;
}

export function clearOfOthers(
  organisms: readonly (Point & { readonly slot: number })[],
  slot: number,
  cell: Point,
): boolean {
  return organisms.every((other) => other.slot === slot || farEnough(other, cell));
}

export function nearestCell(
  from: Point,
  reach: number,
  isFree: (cell: Point) => boolean,
): Point | null {
  if (isFree(from)) return { x: from.x, y: from.y };
  for (let ring = 1; ring <= reach; ring += 1) {
    let best: Point | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let dx = -ring; dx <= ring; dx += 1) {
      for (let dy = -ring; dy <= ring; dy += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
        const candidate = { x: from.x + dx, y: from.y + dy };
        const distance = dx * dx + dy * dy;
        if (distance < bestDistance && isFree(candidate)) {
          best = candidate;
          bestDistance = distance;
        }
      }
    }
    if (best !== null) return best;
  }
  return null;
}

export function filledCells(
  cells: readonly Point[],
  count: number,
  isInside: (cell: Point) => boolean,
): readonly Point[] {
  const filled = [...cells];
  const isFree = (cell: Point): boolean =>
    isInside(cell) && filled.every((taken) => farEnough(taken, cell));
  while (filled.length < count) {
    const crowded = cells[filled.length % cells.length];
    if (crowded === undefined) break;
    filled.push(nearestCell(crowded, BALANCE.ocean.move.searchCells, isFree) ?? crowded);
  }
  return filled;
}
