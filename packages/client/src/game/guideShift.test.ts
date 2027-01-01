import { describe, expect, it } from "vitest";
import { shiftFor } from "./guideShift";

describe("la carte remonte sous la bulle d'un trajet (ADR 0279)", () => {
  it("rien ne bouge si tout se voit déjà", () => {
    expect(shiftFor([{ top: 300, high: 64, label: 20 }], 560)).toBe(0);
    expect(shiftFor([], 560)).toBe(0);
  });

  it("elle monte juste assez pour montrer le plus bas, son nom compris", () => {
    const placed = [
      { top: 300, high: 64, label: 20 },
      { top: 580, high: 64, label: 20 },
    ];
    expect(shiftFor(placed, 560)).toBe(580 + 32 + 20 + 8 - 560);
  });
});
