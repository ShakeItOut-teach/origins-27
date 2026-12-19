import { describe, expect, it } from "vitest";
import { RING_ORDER } from "../cell/slots";
import { DEFAULT_LAYOUT, SLIDE_SIZE, SPOTS } from "./slideLayout";
import type { Movable } from "./slideLayout";

const ALL: readonly Movable[] = RING_ORDER;

/** Aucune case ne porte deux organites. */
function distinct(layout: Readonly<Record<string, number>>): boolean {
  const spots = Object.values(layout);
  return new Set(spots).size === spots.length;
}

describe("la grille de la lame (ADR 0134)", () => {
  it("20 cases autour de la cellule, jamais sur elle (les 4 × 4 du milieu)", () => {
    expect(SPOTS).toHaveLength(20);
    for (const spot of SPOTS) {
      const inside = (n: number) => n >= 1 && n <= SLIDE_SIZE - 2;
      expect(inside(spot.col) && inside(spot.row)).toBe(false);
    }
    expect(new Set(SPOTS.map((spot) => `${String(spot.col)},${String(spot.row)}`)).size).toBe(20);
  });

  it("à l'origine, chaque organite a sa case, deux organites jamais la même", () => {
    expect(Object.keys(DEFAULT_LAYOUT).sort()).toEqual([...ALL].sort());
    expect(distinct(DEFAULT_LAYOUT)).toBe(true);
  });
});
