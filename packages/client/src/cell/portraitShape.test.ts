import { OUTLINE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { PORTRAIT_SIDE, ciliaPath, cuirassPath, fernFronds, portraitShape } from "./portraitShape";

const SEEDS = Array.from({ length: 500 }, (_, index) => index);

function reach(path: string): readonly number[] {
  return (path.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
}

describe("la forme d'un portrait (ADR 0191)", () => {
  it("la même place donne toujours la même membrane, une autre place en donne une autre", () => {
    const ring = (seed: number): string => portraitShape(seed, "membrane").ring(1);
    expect(ring(7)).toBe(ring(7));
    expect(new Set(SEEDS.map(ring)).size).toBe(SEEDS.length);
  });

  it("rien ne sort de l'image, contour compris, pour les 500 places", () => {
    const paths = SEEDS.flatMap((seed) => [
      ...OUTLINE_IDS.map((outline) => portraitShape(seed, outline).ring(1)),
      ciliaPath(seed, false),
      ciliaPath(seed, true),
      cuirassPath(seed, false),
      cuirassPath(seed, true),
    ]);
    const ferns = [true, false].flatMap((small) =>
      fernFronds(small).flatMap(({ stem, leaves }) => [stem, leaves]),
    );
    const all = [...paths, ...ferns].map(reach);
    expect(all.every((numbers) => numbers.length > 0)).toBe(true);
    expect(Math.min(...all.map((numbers) => Math.min(...numbers)))).toBeGreaterThanOrEqual(-4);
    expect(Math.max(...all.map((numbers) => Math.max(...numbers)))).toBeLessThanOrEqual(
      PORTRAIT_SIDE + 4,
    );
  });

  it("un contour qui se dessine autour laisse la place à la membrane", () => {
    const radius = (outline: (typeof OUTLINE_IDS)[number]) => portraitShape(1, outline).radius;
    for (const outline of ["cilia", "cuirass", "ferns"] as const)
      expect(radius(outline)).toBeLessThan(radius("membrane"));
  });

  it("à 40 px, rien n'est calculé qui ne se dessine pas", () => {
    const small = portraitShape(3, "cilia", true);
    const big = portraitShape(3, "cilia");
    expect(small.inside.vesicles).toEqual([]);
    expect(small.inside.mitochondria).toEqual([]);
    expect(small.hatches).toBe("");
    expect(big.inside.vesicles.length * big.inside.mitochondria.length).toBeGreaterThan(0);
    expect(small.inside.nucleus).toEqual(big.inside.nucleus);
    expect(small.ring(1)).toBe(big.ring(1));
    expect(small.shine).toBe(big.shine);
  });

  it("à 40 px, moins de cils et de plaques qu'en grand", () => {
    const count = (path: string): number => path.split("M").length - 1;
    expect(count(ciliaPath(3, true))).toBeLessThan(count(ciliaPath(3, false)));
    expect(count(cuirassPath(3, true))).toBeLessThan(count(cuirassPath(3, false)));
    const leaves = (small: boolean): number =>
      fernFronds(small).reduce((sum, frond) => sum + count(frond.leaves), 0);
    expect(leaves(true)).toBeLessThan(leaves(false));
  });
});
