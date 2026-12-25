import { partyOf } from "@o27/core";
import { describe, expect, it } from "vitest";
import { alongRoad, CELL_HALF, groupAlong, roadTo } from "./tripRoad";
import { army, depthIn, oceanLay, PHONE, swimTo, tripTo } from "./tripSwim.fixture";
import { timeDown, timeSpot } from "./tripTime";
import type { TripRoom } from "./tripTime";

const ROOM: TripRoom = {
  camera: { x: 0, y: 0, span: 37.5 },
  frame: { width: 375, height: 640 },
  scene: {
    solid: [],
    tools: { tools: 2, zoom: 2, dock: 3 },
    line: [],
    zones: [],
    column: String,
    row: String,
  },
};
const HOME = { x: 0, y: 0 };

describe("le temps écrit sur le trajet", () => {
  it("suit la route courbe, pas la ligne droite entre la cellule et sa cible", () => {
    const wall = { x: 0, y: -130, width: 90, height: 60 };
    const road = roadTo({
      to: { x: 0, y: -260 },
      cell: 10,
      half: 29,
      blocks: [wall],
      label: null,
      taken: [],
      room: null,
    });
    const at = timeSpot({ home: HOME, road, reach: 0.45, text: "3 min 53", down: 46 }, ROOM);
    expect(Math.abs(at.x * 10)).toBeGreaterThan(45);
    const near = road.dots.map(({ x, y }) => Math.hypot(x - at.x * 10, y - at.y * 10));
    expect(Math.min(...near)).toBeLessThan(12);
  });

  it("se pose sous le groupe, jamais dessus : plus bas pour une grande armée et au combat", () => {
    const lay = oceanLay(4, PHONE);
    const [id = ""] = lay.ids;
    const down = (total: number, reach: number): number =>
      timeDown(swimTo(lay, tripTo(id, { party: army(total) })), reach);
    expect(down(3, 0.5)).toBeGreaterThanOrEqual(31);
    expect(down(2400, 0.5)).toBeGreaterThan(down(3, 0.5));
    expect(down(2400, 1)).toBeGreaterThan(60);
    expect(timeDown(swimTo(lay, tripTo(id, { party: null })), 0.5)).toBe(31);
  });

  it("au combat, l'étiquette ne couvre aucune cellule, d'où que vienne le groupe", () => {
    const { ground } = oceanLay(4, PHONE);
    const open = { ...ground, home: HOME, cell: 1, places: [], buttons: [], room: null };
    for (const [x, y] of [
      [0, -260],
      [0, 260],
      [-260, 0],
      [260, 0],
    ] as const) {
      const lay = { ground: open, placed: new Map([["t", { x, y }]]), ids: ["t"] };
      for (const total of [3, 200, 2400]) {
        const swim = swimTo(lay, tripTo("t", { party: army(total) }));
        const { road, seats } = swim;
        const at = { x: 0, y: 0, turn: 0, fit: 1 };
        alongRoad(road, groupAlong(road.long, 1) / road.long, at);
        const pill = { x: at.x, y: at.y + timeDown(swim, 1), width: 90, height: 28 };
        const covered = seats.filter(
          (seat) =>
            depthIn([pill], { x: road.to.x + seat.x, y: road.to.y + seat.y }, CELL_HALF) > 0,
        );
        expect(covered, `${String(x)}, ${String(y)}, ${String(total)}`).toEqual([]);
        expect(pill.y - road.to.y).toBeLessThan(135);
      }
    }
  });

  it("au retour, le temps se place sous les survivantes", () => {
    const lay = oceanLay(4, PHONE);
    const [id = ""] = lay.ids;
    const party = partyOf({ hunter: 2400 });
    const down = (left: ReturnType<typeof partyOf> | null): number =>
      timeDown(swimTo(lay, tripTo(id, { party, left })), 0.5);
    expect(down(partyOf({ hunter: 200 }))).toBeLessThan(down(party));
    expect(down(partyOf({ hunter: 200 }))).toBe(31);
    expect(down(null)).toBe(down(party));
  });
});
