export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export const LETTER_PX = 7.2;
const BUCKET = 128;

export function overlaps(a: Box, b: Box): boolean {
  return (
    Math.abs(a.x - b.x) * 2 < a.width + b.width && Math.abs(a.y - b.y) * 2 < a.height + b.height
  );
}

export class BoxSet {
  private readonly buckets = new Map<string, Box[]>();

  constructor(boxes: readonly Box[] = []) {
    for (const box of boxes) this.add(box);
  }

  private keys(box: Box): string[] {
    const keys: string[] = [];
    const from = Math.floor((box.x - box.width / 2) / BUCKET);
    const to = Math.floor((box.x + box.width / 2) / BUCKET);
    const top = Math.floor((box.y - box.height / 2) / BUCKET);
    const bottom = Math.floor((box.y + box.height / 2) / BUCKET);
    for (let column = from; column <= to; column += 1) {
      for (let row = top; row <= bottom; row += 1) {
        keys.push(`${String(column)}:${String(row)}`);
      }
    }
    return keys;
  }

  hits(box: Box): boolean {
    return this.keys(box).some((key) =>
      (this.buckets.get(key) ?? []).some((other) => overlaps(box, other)),
    );
  }

  add(box: Box): void {
    for (const key of this.keys(box)) {
      const bucket = this.buckets.get(key);
      if (bucket === undefined) this.buckets.set(key, [box]);
      else bucket.push(box);
    }
  }
}
