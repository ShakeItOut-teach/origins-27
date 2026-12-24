import { describe, expect, it } from "vitest";
import type { Box } from "./mapBoxes";
import { alongRoad, groupAlong, roadTo, TRIP_STOP } from "./tripRoad";
import type { RoadPlace, RoadPlan } from "./tripRoad";
import {
  depthIn,
  DESK,
  dropLay,
  oceanLay,
  PHONE,
  swimTo,
  TALL,
  tripTo,
  wallsAround,
} from "./tripSwim.fixture";
import type { Lay } from "./tripSwim.fixture";
import type { Spot } from "./worldView";

const plan = (more: Partial<RoadPlan> = {}): RoadPlan => ({
  to: { x: 300, y: 0 },
  cell: 1,
  half: 29,
  blocks: [],
  label: null,
  taken: [],
  room: null,
  ...more,
});
const WALL: Box = { x: 150, y: 0, width: 82, height: 82 };
const place = (): RoadPlace => ({ x: 0, y: 0, turn: 0, fit: 1 });
const middleOf = ({ dots, long }: ReturnType<typeof roadTo>): readonly Spot[] =>
  dots.filter(({ run }) => run > 60 && run < long - 50);

describe("la route d'une sortie", () => {
  it("sans rien sur son chemin, elle va tout droit", () => {
    const road = roadTo(plan());
    expect(road.long).toBeCloseTo(300);
    expect(road.dots.every(({ y, turn, fit }) => y === 0 && turn === 0 && fit === 1)).toBe(true);
  });

  it("un lieu au milieu : elle passe à côté, et part et arrive au même endroit", () => {
    const road = roadTo(plan({ blocks: [WALL] }));
    expect(middleOf(road).every((spot) => depthIn([WALL], spot, 14) === 0)).toBe(true);
    expect(road.dots[0]).toMatchObject({ x: 0, y: 0, run: 0 });
    expect(road.dots.at(-1)).toMatchObject({ x: 300, y: 0, run: road.long });
    expect(road.long).toBeGreaterThan(300);
    expect(road.long).toBeLessThan(420);
  });

  it("deux sorties vers le même côté ne prennent pas la même route", () => {
    const first = roadTo(plan({ blocks: [WALL] }));
    const second = roadTo(plan({ blocks: [WALL], taken: first.dots.slice(6, -3) }));
    const sides = [first, second].map((road) => Math.sign(road.dots[12]?.y ?? 0));
    expect(sides[0]).not.toBe(sides[1]);
  });

  it("entre deux lieux serrés, le groupe se resserre", () => {
    const pass = [-220, 220].map((y): Box => ({ x: 150, y, width: 82, height: 402 }));
    const road = roadTo(plan({ blocks: pass }));
    expect(alongRoad(road, 0.5, place()).fit).toBeLessThan(0.6);
    expect(alongRoad(road, 0, place()).fit).toBe(1);
  });

  it("le même décor donne toujours la même route", () => {
    expect(roadTo(plan({ blocks: [WALL] }))).toEqual(roadTo(plan({ blocks: [WALL] })));
  });

  it("une longue route ne regarde, à chaque pas, que les lieux proches", () => {
    let reads = 0;
    const seen = (box: Box): Box =>
      new Proxy(box, {
        get: (from, key) => {
          reads += 1;
          return Reflect.get(from, key) as unknown;
        },
      });
    const blocks = Array.from({ length: 1000 }, (_, index) =>
      seen({ x: 4 * index - 1000, y: (index % 2 === 0 ? 1 : -1) * 90, width: 60, height: 60 }),
    );
    const road = roadTo(plan({ to: { x: 2000, y: 0 }, blocks }));
    expect(road.dots.length).toBeGreaterThan(160);
    expect(reads).toBeLessThan(10_000_000);
  });

  it("on avance sans saut, à la vitesse demandée, tourné vers la suite", () => {
    const road = roadTo(plan({ blocks: [WALL] }));
    const was = { ...alongRoad(road, 0, place()) };
    for (let step = 1; step <= 400; step += 1) {
      const now = alongRoad(road, step / 400, place());
      const went = Math.hypot(now.x - was.x, now.y - was.y);
      expect(went).toBeLessThanOrEqual(road.long / 400 + 1e-6);
      expect(went).toBeGreaterThan((road.long / 400) * 0.8);
      const ahead = Math.cos(now.turn) * (now.x - was.x) + Math.sin(now.turn) * (now.y - was.y);
      expect(ahead).toBeGreaterThan(went * 0.8);
      Object.assign(was, now);
    }
  });

  it("au départ, le groupe ne cache pas la cellule ; à l'arrivée, il s'arrête avant l'anneau", () => {
    expect(groupAlong(300, 0)).toBe(64);
    expect(groupAlong(300, 1)).toBe(300 - TRIP_STOP);
    expect(groupAlong(60, 0)).toBe(30);
  });
});

const SLOTS = Array.from({ length: 22 }, (_, index) => index * 23);
const SEAS = Array.from({ length: 11 }, (_, index) => index * 46);
const roadsOn = (lays: readonly Lay[]) =>
  lays.flatMap((lay) =>
    lay.ids.map((id) => {
      const walls = wallsAround(lay, id);
      const middle = middleOf(swimTo(lay, tripTo(id)).road);
      return Math.max(0, ...middle.map((spot) => depthIn(walls, spot)));
    }),
  );
const freeShare = (depths: readonly number[]): number =>
  depths.filter((depth) => depth === 0).length / depths.length;

describe("les routes sur de vraies cartes", () => {
  it.each([
    ["375 px", PHONE, 0.9],
    ["412 px", TALL, 0.95],
    ["l'ordinateur", DESK, 0.98],
  ] as const)("la goutte, %s : les routes contournent les lieux", (_, frame, least) => {
    const depths = roadsOn(SLOTS.map((slot) => dropLay(slot, frame)));
    expect(depths.length).toBeGreaterThan(150);
    expect(freeShare(depths)).toBeGreaterThanOrEqual(least);
    expect(Math.max(...depths)).toBeLessThan(24);
  });

  it.each([
    ["375 px", PHONE, 0.75],
    ["l'ordinateur", DESK, 0.88],
  ] as const)(
    "l'océan, %s : de même, dans une eau bien plus pleine",
    (_, frame, least) => {
      const depths = roadsOn(SEAS.map((slot) => oceanLay(slot, frame)));
      expect(freeShare(depths)).toBeGreaterThanOrEqual(least);
      expect(Math.max(...depths)).toBeLessThan(24);
    },
    20_000,
  );

  it("vue de loin, l'océan garde des routes droites et trois cellules au plus", () => {
    const lay = oceanLay(4, PHONE, 0.1);
    for (const id of lay.ids) {
      const { road, crew } = swimTo(lay, tripTo(id));
      expect(road.long).toBeCloseTo(Math.hypot(road.to.x, road.to.y));
      expect(crew).toHaveLength(3);
    }
  });
});
