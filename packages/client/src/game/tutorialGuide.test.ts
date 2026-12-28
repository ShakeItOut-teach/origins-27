import { describe, expect, it } from "vitest";
import { MOVING_MAX } from "./livingTroops";
import { MAX_SWIMS, SWIM_PARTS, addSwim, endSwim, guideSpot, tutoMoving } from "./tutorialGuide";
import type { Swim } from "./tutorialGuide";

const swim = (id: number, element: string): Swim<string> => ({
  id,
  element,
  turn: "",
  transform: "none",
  x: 0,
  y: 0,
});

describe("le guide du tuto qui file (ADR 0137)", () => {
  it("part de sa place exacte, aller et venir compris", () => {
    const spot = guideSpot(
      { left: 80, top: 259 },
      { left: "18.9773px", top: "12.95px", transform: "matrix(1, 0, 0, 1, 5, 7)" },
      { x: 1, y: 1 },
    );
    expect(spot.x).toBeCloseTo(98.9773);
    expect(spot.y).toBeCloseTo(271.95);
    expect(spot.transform).toBe("matrix(1, 0, 0, 1, 5, 7)");
  });

  it("une place illisible : il part du point touché", () => {
    const place = { left: "auto", top: "", transform: "matrix(1, 0, 0, 1, 5, 7)" };
    expect(guideSpot({ left: 80, top: 259 }, place, { x: 5, y: 6 })).toEqual({
      x: 5,
      y: 6,
      transform: "none",
    });
  });

  it("le tuto, cadre compris, ne fait pas bouger plus que le budget du téléphone (G-54)", () => {
    expect(tutoMoving(MAX_SWIMS)).toBe(2 + MAX_SWIMS * SWIM_PARTS);
    expect(tutoMoving(MAX_SWIMS)).toBeLessThanOrEqual(MOVING_MAX);
  });

  it("au plus deux nages à la fois : la plus ancienne s'en va et rend son guide", () => {
    let swims: Swim<string>[] = [];
    for (let id = 1; id <= MAX_SWIMS; id += 1) {
      const after = addSwim(swims, swim(id, `bouton ${String(id)}`));
      expect(after.free).toBeNull();
      swims = after.swims;
    }
    const after = addSwim(swims, swim(MAX_SWIMS + 1, "un autre bouton"));
    expect(after.swims.map((entry) => entry.id)).toEqual([
      ...Array.from({ length: MAX_SWIMS - 1 }, (_, index) => index + 2),
      MAX_SWIMS + 1,
    ]);
    expect(after.free).toBe("bouton 1");
  });

  it("finie, une nage rend son guide à l'élément, sauf si une autre part encore de lui", () => {
    const swims = [swim(1, "cellule"), swim(2, "cellule"), swim(3, "case")];
    const first = endSwim(swims, 1);
    expect(first.free).toBeNull();
    expect(first.swims.map((entry) => entry.id)).toEqual([2, 3]);
    expect(endSwim(first.swims, 2).free).toBe("cellule");
    expect(endSwim(swims, 9)).toEqual({ swims, free: null });
  });
});
