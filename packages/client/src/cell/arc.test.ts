import { describe, expect, it } from "vitest";
import { traceArc } from "./arc";

/** Les planches telles qu'elles sont écrites (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
        readdirSync: (path: URL) => string[];
      };
    };
  }
).process.getBuiltinModule("node:fs");

/** Les points reçus par le chemin, dans l'ordre : le `moveTo` puis chaque `lineTo`. */
function traced(
  x: number,
  y: number,
  radius: number,
  from: number,
  to: number,
): Array<readonly [number, number]> {
  const points: Array<readonly [number, number]> = [];
  const path = {
    moveTo(x: number, y: number) {
      points.push([x, y]);
      return path;
    },
    lineTo(x: number, y: number) {
      points.push([x, y]);
      return path;
    },
  };
  traceArc(path as never, { x, y, radius, from, to });
  return points;
}

describe("un arc tracé sans point en double (les traits qui traversaient la cellule)", () => {
  it("ne pose jamais deux fois de suite le même point", () => {
    for (const [x, y, r, from, to] of [
      [120, 80, 30, Math.PI * 1.05, Math.PI * 1.5],
      [200, 210, 0.5, -2.9, -1.8],
      [10, 10, 400, 0, Math.PI * 2],
      [50, 60, 12, Math.PI * 0.95, Math.PI * 1.75],
    ] as const) {
      const points = traced(x, y, r, from, to);
      expect(points.length).toBeGreaterThan(6);
      for (let index = 1; index < points.length; index++) {
        const [px, py] = points[index - 1] ?? [0, 0];
        const [qx, qy] = points[index] ?? [0, 0];
        expect(Math.hypot(qx - px, qy - py)).toBeGreaterThan(0);
      }
    }
  });

  it("part du début de l'arc et finit à sa fin", () => {
    const points = traced(100, 100, 50, 0, Math.PI / 2);
    expect(points[0]?.[0]).toBeCloseTo(150);
    expect(points[0]?.[1]).toBeCloseTo(100);
    expect(points.at(-1)?.[0]).toBeCloseTo(100);
    expect(points.at(-1)?.[1]).toBeCloseTo(150);
  });

  it("aucune planche n'emploie plus `arc` de PixiJS, qui doublait le premier point", () => {
    const folder = new URL("./", import.meta.url);
    const offenders = disk
      .readdirSync(folder)
      .filter((name) => /\.tsx?$/.test(name) && !name.endsWith(".test.ts") && name !== "arc.ts")
      .filter((name) => /\.arc\(/.test(disk.readFileSync(new URL(name, folder), "utf8")));
    expect(offenders).toEqual([]);
  });
});
