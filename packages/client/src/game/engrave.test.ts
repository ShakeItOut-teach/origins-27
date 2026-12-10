import { describe, expect, it } from "vitest";
import { body, circle, engrave, hatchPath, seedOf, stipplePath, stroke } from "./engrave";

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
