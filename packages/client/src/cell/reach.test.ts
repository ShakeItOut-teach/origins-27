import { describe, expect, it } from "vitest";
import { ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId, TraitId } from "@o27/data";
import type { Graphics } from "pixi.js";
import { drawScene, makeDecor } from "./draw";
import type { Scene } from "./draw";
import { LENS_IN_ORGANELLES as LENS, cellBody, cellZone } from "./reach";

const SIDE = 1000;

interface Inked {
  readonly color?: number;
  readonly alpha?: number;
}

function seen(scene: Scene, seconds: number): [number, number][] {
  const points: [number, number][] = [];
  let path: [number, number][] = [];
  const ink = (style: Inked): unknown => {
    if (style.color !== 0x000000 && (style.alpha ?? 1) >= 0.3) points.push(...path);
    path = [];
    return brush;
  };
  const push = (x: number, y: number): unknown => {
    path.push([x, y]);
    return brush;
  };
  const brush: Record<string, unknown> = {
    clear: () => brush,
    circle: (x: number, y: number, r: number) => {
      for (let turn = 0; turn < 16; turn++) {
        const a = (turn / 8) * Math.PI;
        path.push([x + r * Math.cos(a), y + r * Math.sin(a)]);
      }
      return brush;
    },
    ellipse: (x: number, y: number) => push(x, y),
    poly: (flat: number[]) => {
      for (let at = 0; at < flat.length; at += 2) path.push([flat[at] ?? 0, flat[at + 1] ?? 0]);
      return brush;
    },
    moveTo: push,
    lineTo: push,
    arc: (x: number, y: number) => push(x, y),
    quadraticCurveTo: (_cx: number, _cy: number, x: number, y: number) => push(x, y),
    bezierCurveTo: (_a: number, _b: number, _c: number, _d: number, x: number, y: number) =>
      push(x, y),
    fill: ink,
    stroke: ink,
  };
  drawScene(
    brush as unknown as Graphics,
    SIDE,
    SIDE,
    seconds,
    seconds * 1000,
    scene,
    { ...makeDecor(3), motes: [] },
    [],
    0,
  );
  const unit = SIDE / LENS;
  return points.map(([x, y]) => [(x - SIDE / 2) / unit, (y - SIDE / 2) / unit]);
}

const scene = (level: number, traits: readonly TraitId[]): Scene => ({
  seed: 3,
  creature: { hue: 200, pigmentSpots: 3, traits, size: level * ORGANELLE_IDS.length },
  organelles: Object.fromEntries(ORGANELLE_IDS.map((id) => [id, level])) as Record<
    OrganelleId,
    number
  >,
  building: null,
  researching: false,
});

const CASES: readonly (readonly [string, Scene])[] = [
  ["neuve", scene(0, [])],
  ["jeune", scene(1, ["glow"])],
  ["grande", scene(5, ["mouth", "plates", "darts"])],
  ["aux longs cils", scene(5, ["longCilia"])],
  ["à double paroi", scene(1, ["thickWall"])],
  ["cuirassée", scene(2, ["thickWall", "cyst"])],
  ["à bourgeons", scene(2, ["buds"])],
  ["qui essaime", scene(1, ["swarm"])],
  ["à flagelle", scene(2, ["whip"])],
];

describe("la place réservée à la cellule suit son dessin (ADR 0182)", () => {
  it.each(CASES)("%s : rien du dessin ne dépasse, et rien d'inutile autour", (_, one) => {
    const zone = cellZone(one);
    let widest = 0;
    const out: string[] = [];
    for (let seconds = 0; seconds < 60; seconds += 0.7) {
      for (const [x, y] of seen(one, seconds)) {
        const past = Math.min(...zone.map((disc) => Math.hypot(x - disc.x, y - disc.y) - disc.r));
        const lens = Math.hypot(x, y) > LENS / 2;
        if (past > 0.03 && !lens) out.push(`${x.toFixed(2)} ; ${y.toFixed(2)}`);
        if (zone.length === 1) widest = Math.max(widest, Math.hypot(x, y));
      }
    }
    expect(out.slice(0, 5)).toEqual([]);
    if (zone.length === 1) expect((zone[0]?.r ?? 9) - widest).toBeLessThan(0.12);
  });

  it("jamais plus large que la lentille où elle se dessine, à tout niveau", () => {
    for (const level of [0, 5, 40, 400])
      for (const disc of cellZone(scene(level, ["longCilia", "swarm", "thickWall"])))
        expect(disc.r).toBeLessThanOrEqual(LENS / 2);
  });

  it("le corps seul, sans ses cils, où une pastille ne se pose pas", () => {
    const one = scene(5, ["longCilia"]);
    expect(cellBody(one)).toBeLessThan(cellZone(one)[0]?.r ?? 0);
    expect(cellBody(scene(0, []))).toBeLessThan(cellBody(one));
  });
});
