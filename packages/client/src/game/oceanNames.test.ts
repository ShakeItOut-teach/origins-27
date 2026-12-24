import { describe, expect, it } from "vitest";
import { overlaps } from "./mapBoxes";
import type { Box } from "./mapBoxes";
import { circleNames, waterNames } from "./oceanNames";
import type { NameSpot } from "./oceanNames";

const CELL = 18;
const circle = { outer: 80, text: "Zone de minuit · ", fact: "Jour 6" };
const boxOf = (spot: NameSpot): Box => ({
  x: spot.x * CELL,
  y: spot.y * CELL,
  width: (spot.text + spot.fact).length * 7,
  height: 20,
});

describe("les noms écrits sur l'eau", () => {
  it("chaque cercle redit son nom tout autour, sur son trait, à une place qui ne bouge pas", () => {
    const names = circleNames([circle], CELL, () => true);
    expect(names.length).toBeGreaterThan(10);
    for (const { x, y, text, fact } of names) {
      expect(text + fact).toBe("Zone de minuit · Jour 6");
      expect(Math.hypot(x, y)).toBeCloseTo(circle.outer);
    }
    expect(circleNames([circle], CELL, () => true)).toEqual(names);
  });

  it("un nom s'écarte de ce qui est déjà là, ou se tait", () => {
    const wall: Box = { x: 0, y: -80 * CELL, width: 60, height: 60 };
    const names = circleNames([circle], CELL, (box) => !overlaps(box, wall));
    expect(names.length).toBeGreaterThan(10);
    expect(names.some((spot) => overlaps(boxOf(spot), wall))).toBe(false);
    expect(circleNames([circle], CELL, () => false)).toEqual([]);
  });

  it("deux noms de zones voisins ne se recouvrent pas", () => {
    const inner = { outer: 79.2, text: "Zone du crépuscule · ", fact: "Jour 3" };
    const names = circleNames([circle, inner], CELL, () => true);
    expect(new Set(names.map(({ text }) => text)).size).toBe(2);
    const boxes = names.map(boxOf);
    expect(boxes.filter((box, i) => boxes.some((o, j) => j > i && overlaps(box, o)))).toEqual([]);
  });

  it("les eaux riches sont nommées dans leur rond, à côté de ce qui les couvre", () => {
    const water = { x: 10, y: 20, radius: 12 };
    const [free] = waterNames([water], "Eaux riches", CELL, () => true);
    expect(free).toMatchObject({ x: 10, y: 20 });
    const wall: Box = { x: 10 * CELL, y: 20 * CELL, width: 60, height: 60 };
    const [moved] = waterNames([water], "Eaux riches", CELL, (box) => !overlaps(box, wall));
    expect(moved?.y).not.toBe(20);
    expect(Math.abs((moved?.y ?? 0) - water.y)).toBeLessThan(water.radius);
    expect(waterNames([water], "Eaux riches", CELL, () => false)).toEqual([]);
  });
});
