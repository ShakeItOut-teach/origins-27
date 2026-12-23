import { describe, expect, it } from "vitest";
import { essencePlaces } from "./essencePlaces";

describe("les essences posées sur la goutte", () => {
  it("il y en a autant que le coffre en a donné", () => {
    for (const count of [1, 3, 10]) expect(essencePlaces(count)).toHaveLength(count);
  });

  it("elles se tiennent au bord, sans couvrir la forme au milieu", () => {
    for (const { x, y } of essencePlaces(10)) {
      expect(Math.hypot(x - 0.5, y - 0.5)).toBeCloseTo(0.44);
      expect(y).toBeGreaterThan(0.5);
    }
  });
});
