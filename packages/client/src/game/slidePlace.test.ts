import { describe, expect, it } from "vitest";
import { readPlace } from "./slidePlace";

describe("la place gardée d'un organite (ADR 0182, C-16)", () => {
  it("une part de la plaque se relit telle quelle", () => {
    expect(readPlace({ x: 0, y: 1 })).toEqual({ x: 0, y: 1 });
    expect(readPlace({ x: 0.1234, y: 0.5, z: 3 })).toEqual({ x: 0.1234, y: 0.5 });
  });

  it("un numéro de case d'avant devient le même endroit : le tour de la grille de 6 × 6", () => {
    const ring: (readonly [number, number])[] = [];
    for (let col = 0; col < 5; col++) ring.push([col, 0]);
    for (let row = 0; row < 5; row++) ring.push([5, row]);
    for (let col = 5; col > 0; col--) ring.push([col, 5]);
    for (let row = 5; row > 0; row--) ring.push([0, row]);
    ring.forEach(([col, row], spot) => {
      const place = readPlace(spot);
      expect(place?.x, String(spot)).toBeCloseTo(col / 5);
      expect(place?.y, String(spot)).toBeCloseTo(row / 5);
    });
  });

  it("une valeur abîmée est oubliée", () => {
    for (const bad of [
      -1,
      20,
      2.5,
      Number.NaN,
      "3",
      null,
      undefined,
      true,
      [],
      {},
      { x: 0.5 },
      { x: 1.2, y: 0 },
      { x: 0, y: -0.1 },
      { x: "0", y: 0 },
      { x: null, y: 0 },
    ])
      expect(readPlace(bad), JSON.stringify(bad)).toBeNull();
  });
});
