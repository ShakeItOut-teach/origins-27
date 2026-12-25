import { describe, expect, it } from "vitest";
import type { Box } from "./mapBoxes";
import { slid } from "./nearCamera";
import { labelBeside } from "./tripScene";
import { seatsAround } from "./tripSeats";
import {
  army,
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

const SLOTS = Array.from({ length: 22 }, (_, index) => index * 23);
const SEAS = Array.from({ length: 11 }, (_, index) => index * 46);
const HALF = 14;

function ownLabel({ ground, placed }: Lay, id: string): Box[] {
  const { home, cell, places, ring } = ground;
  const to = placed.get(id);
  return places.flatMap(({ x, y, box }) => {
    if (x !== to?.x || y !== to.y) return [];
    const label = labelBeside(box, ring);
    return label === null ? [] : [slid(label, (x - home.x) * cell, (y - home.y) * cell)];
  });
}

function hiddenShare(lays: readonly Lay[]): number {
  let [seats, hidden] = [0, 0];
  for (const lay of lays) {
    for (const id of lay.ids) {
      const walls = [...wallsAround(lay, id), ...ownLabel(lay, id)];
      for (const total of [45, 2400]) {
        const trip = swimTo(lay, tripTo(id, { party: army(total) }));
        expect(trip.seats).toHaveLength(trip.crew.length);
        for (const { x, y } of trip.seats) {
          const spot = { x: trip.road.to.x + x, y: trip.road.to.y + y };
          seats += 1;
          if (depthIn(walls, spot, HALF) > 1) hidden += 1;
        }
      }
    }
  }
  return hidden / seats;
}

describe("les places autour de la proie", () => {
  it("la place libre suffit : chacune la sienne, du côté d'où elles viennent, tournée vers la proie", () => {
    const plan = { to: { x: 0, y: 0 }, facing: Math.PI, count: 5, blocks: [], room: null };
    const seats = seatsAround(plan);
    expect(seats).toHaveLength(5);
    expect(seats[0]).toMatchObject({ side: 0, far: 45 });
    expect(seats.every(({ far }) => far === 45)).toBe(true);
    for (const [index, one] of seats.entries()) {
      for (const other of seats.slice(index + 1)) {
        expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThanOrEqual(28);
      }
    }
  });

  it("sans aucune place libre, elles se serrent au lieu de disparaître", () => {
    const wall = { x: 0, y: 0, width: 400, height: 400 };
    const plan = { to: { x: 0, y: 0 }, facing: 0, count: 12, blocks: [wall], room: null };
    expect(seatsAround(plan)).toHaveLength(12);
  });

  it("une cible marquée : les cellules évitent son nom et son repère", () => {
    const lay = oceanLay(4, PHONE);
    const [id = ""] = lay.ids;
    const { x = 0, y = 0 } = lay.placed.get(id) ?? {};
    const mark = { x: 0, y: 13, width: 110, height: 78 };
    const name = { x: 0, y: -42, width: 96, height: 32 };
    const places = [mark, name].map((box) => ({ x, y, box }));
    const ground = { ...lay.ground, places, buttons: [], room: null };
    const trip = swimTo({ ...lay, ground }, tripTo(id, { party: army(300) }));
    const said = [mark, name].flatMap((box) => labelBeside(box, ground.ring) ?? []);
    expect([trip.seats.length, said.length]).toEqual([9, 2]);
    for (const seat of trip.seats) expect(depthIn(said, seat, HALF)).toBe(0);
  });

  it("la goutte : au combat, presque aucune cellule sous une étiquette, un lieu ou un bouton", () => {
    expect(hiddenShare(SLOTS.map((slot) => dropLay(slot, PHONE)))).toBeLessThan(0.005);
    expect(hiddenShare(SLOTS.map((slot) => dropLay(slot, TALL)))).toBeLessThan(0.005);
    expect(hiddenShare(SLOTS.map((slot) => dropLay(slot, DESK)))).toBe(0);
  }, 20_000);

  it("l'océan, bien plus plein : au plus une sur vingt", () => {
    expect(hiddenShare(SEAS.map((slot) => oceanLay(slot, PHONE)))).toBeLessThan(0.05);
    expect(hiddenShare(SEAS.map((slot) => oceanLay(slot, DESK)))).toBeLessThan(0.005);
  }, 20_000);
});
