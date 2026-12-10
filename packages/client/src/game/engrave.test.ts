import { describe, expect, it } from "vitest";
import {
  beads,
  blot,
  body,
  circle,
  dot,
  ellipse,
  engrave,
  hatchPath,
  laurel,
  leaf,
  seedOf,
  spokes,
  star,
  stipplePath,
  stroke,
} from "./engrave";

/** Les points d'un chemin : chaque « M x y ». */
const starts = (d: string): number[][] =>
  [...d.matchAll(/M(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);

describe("la gravure d'une icône (charte Atlas, § 7)", () => {
  it("met les hachures du côté de l'ombre, en bas à droite", () => {
    for (const [x, y] of starts(hatchPath(56)))
      expect((x ?? 0) + (y ?? 0)).toBeGreaterThanOrEqual(56);
  });

  it("serre les hachures vers le bas", () => {
    const sums = starts(hatchPath(40)).map(([x, y]) => (x ?? 0) + (y ?? 0));
    const first = (sums[1] ?? 0) - (sums[0] ?? 0);
    const last = (sums[sums.length - 1] ?? 0) - (sums[sums.length - 2] ?? 0);
    expect(last).toBeLessThan(first);
  });

  it("croise les hachures seulement au plus sombre", () => {
    const plain = hatchPath(40).length;
    const crossed = hatchPath(40, 70).length;
    expect(crossed).toBeGreaterThan(plain);
    expect(hatchPath(40, 200)).toBe(hatchPath(40));
  });

  it("pointille la matière plus serrée vers le bord, toujours de la même façon", () => {
    const dots = starts(stipplePath([0, 0, 40, 40], 4, 7));
    expect(stipplePath([0, 0, 40, 40], 4, 7)).toBe(stipplePath([0, 0, 40, 40], 4, 7));
    const edge = dots.filter(([x, y]) => Math.hypot((x ?? 0) - 20, (y ?? 0) - 20) > 14).length;
    const middle = dots.filter(([x, y]) => Math.hypot((x ?? 0) - 20, (y ?? 0) - 20) < 6).length;
    // L'anneau du bord est 3,4 fois plus grand que le cœur ; il a bien plus de points encore.
    expect(edge).toBeGreaterThan(middle * 6);
  });

  it("donne à chaque icône son propre pointillé", () => {
    expect(seedOf("tab-cell")).not.toBe(seedOf("tab-map"));
  });

  it("calcule hachures et pointillé pour une forme, et laisse un trait tel quel", () => {
    const line = stroke("M0 0L10 10", 2);
    const [cell, kept] = engrave("essai", [
      body(circle(24, 24, 10), { box: [14, 14, 34, 34], hatch: { from: 50 }, stipple: 3 }),
      line,
    ]);
    expect(cell?.kind).toBe("body");
    if (cell?.kind !== "body") return;
    expect(cell.hatchD).not.toBe("");
    expect(cell.stippleD).not.toBe("");
    expect(kept).toBe(line);
  });

  it("ne hachure ni ne pointille une forme qui ne le demande pas", () => {
    const [plain] = engrave("essai", [body(circle(24, 24, 10))]);
    expect(plain?.kind === "body" && plain.hatchD === "" && plain.stippleD === "").toBe(true);
  });
});

/** Les sommets d'une ligne brisée « M x yL x y… ». */
const corners = (d: string): number[][] =>
  [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);

describe("les formes de base des icônes", () => {
  it("trace un cercle et une ellipse par deux demi-arcs, du bord gauche", () => {
    expect(circle(24, 24, 10)).toBe("M14 24a10 10 0 1 0 20 0a10 10 0 1 0 -20 0z");
    expect(ellipse(24, 20, 8, 4)).toBe("M16 20a8 4 0 1 0 16 0a8 4 0 1 0 -16 0z");
  });

  it("donne à une étoile deux sommets par branche, alternés entre ses deux rayons", () => {
    const points = corners(star([24, 24], 10, 4));
    expect(points).toHaveLength(10);
    const radii = points.map(([x, y]) => Math.round(Math.hypot((x ?? 0) - 24, (y ?? 0) - 24)));
    expect(radii).toEqual([10, 4, 10, 4, 10, 4, 10, 4, 10, 4]);
    // La première branche pointe vers le haut.
    expect(points[0]).toEqual([24, 14]);
    expect(corners(star([24, 24], 6, 2, 4))).toHaveLength(8);
  });

  it("pose un trait tous les `step` degrés, du rayon intérieur au rayon extérieur", () => {
    const d = spokes([24, 24], 10, 20, 45);
    expect(d.match(/M/g)).toHaveLength(8);
    const [inner, outer] = corners(d);
    expect(inner).toEqual([34, 24]);
    expect(outer).toEqual([44, 24]);
    expect(spokes([24, 24], 10, 20, 90, 45).startsWith("M31.07 31.07")).toBe(true);
  });

  it("enfile des perles régulières sur une ellipse", () => {
    const points = corners(beads(24, 24, 10, 5, 4));
    expect(points).toEqual([
      [34, 24],
      [24, 29],
      [14, 24],
      [24, 19],
    ]);
  });

  it("tourne une feuille autour de son centre", () => {
    expect(leaf(10, 10, 2, 1, 0)).toBe("M8 10a2 1 0 1 0 4 0a2 1 0 1 0 -4 0z");
    expect(leaf(10, 10, 2, 1, 90).startsWith("M10 8a2 1 90")).toBe(true);
  });

  it("garnit chaque branche de laurier de huit feuilles, de part et d'autre", () => {
    const d = laurel(24, 14, 3, 10);
    expect(d.match(/Q/g)).toHaveLength(2);
    expect(d.match(/z/g)).toHaveLength(16);
    // Les deux branches sont symétriques autour du centre.
    const starts = corners(d).filter((_, i) => i === 0);
    expect(starts[0]?.[0]).toBeCloseTo(24 - 5.5);
  });

  it("fait d'un point d'encre un disque plein, et d'une tache un lavis sans trait", () => {
    expect(dot(5, 5, 1)).toEqual({ kind: "stroke", d: circle(5, 5, 1), width: 0, fill: "ink" });
    expect(blot("M0 0h4v4z", "madder")).toEqual({ kind: "blot", d: "M0 0h4v4z", wash: "madder" });
  });
});
