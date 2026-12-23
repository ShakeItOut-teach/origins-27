import { describe, expect, it } from "vitest";
import { DROP_CENTER, DROP_SLOT, dropLayout } from "./dropLayout";
import type { DropItem } from "./dropLayout";
import { overlaps } from "./mapBoxes";

const FRAMES = [
  { width: 375, height: 509 },
  { width: 412, height: 742 },
  { width: 1024, height: 707 },
];

const items = (count: number, angle: (index: number) => number): DropItem[] =>
  Array.from({ length: count }, (_, index) => ({
    id: String(index),
    angle: angle(index),
    band: index % 3,
  }));

describe("la place de chacun dans la goutte", () => {
  for (const frame of FRAMES) {
    const size = `${String(frame.width)}x${String(frame.height)}`;
    const corners = [{ x: frame.width - 28, y: 84, width: 56, height: 168 }];

    it(`${size} : douze êtres, même tous du même côté, ne se touchent jamais`, () => {
      for (const angle of [(index: number) => index * 0.52, () => 0.3]) {
        const placed = [...dropLayout(items(12, angle), frame, corners).values()];
        expect(placed).toHaveLength(12);
        const boxes = placed.map((spot) => ({ ...spot, ...DROP_SLOT }));
        const center = { ...DROP_CENTER, x: frame.width / 2, y: frame.height / 2 };
        for (const [index, box] of boxes.entries()) {
          expect(overlaps(box, center)).toBe(false);
          expect(corners.some((corner) => overlaps(box, corner))).toBe(false);
          expect(boxes.slice(index + 1).some((other) => overlaps(box, other))).toBe(false);
          expect(box.x - box.width / 2).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width / 2).toBeLessThanOrEqual(frame.width);
          expect(box.y + box.height / 2).toBeLessThanOrEqual(frame.height);
        }
      }
    });
  }

  it("la même goutte rend toujours les mêmes places, et garde le bon côté", () => {
    const [frame] = FRAMES;
    if (frame === undefined) throw new Error("aucun écran");
    const one = dropLayout([{ id: "a", angle: 0, band: 1 }], frame, []);
    expect(one).toEqual(dropLayout([{ id: "a", angle: 0, band: 1 }], frame, []));
    expect(one.get("a")?.x).toBeGreaterThan(frame.width / 2);
  });
});
