import type { Point } from "./world";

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

export interface Room {
  readonly clearance: number;
  readonly reach: number;
  readonly isInside: (cell: Point) => boolean;
}

export function filledCells(cells: readonly Point[], count: number, room: Room): readonly Point[] {
  const { clearance, reach, isInside } = room;
  const filled = [...cells];
  const isFree = (cell: Point): boolean =>
    isInside(cell) &&
    filled.every(({ x, y }) => (x - cell.x) ** 2 + (y - cell.y) ** 2 >= clearance * clearance);
  while (filled.length < count) {
    const crowded = cells[filled.length % cells.length];
    if (crowded === undefined) break;
    filled.push(nearestCell(crowded, reach, isFree) ?? crowded);
  }
  return filled;
}
