import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  ZONE_COUNT,
  cellDistance,
  cellIn,
  oceanRivals,
  playerCell,
  rankOf,
  ringCells,
  zoneAt,
} from "./index";
import { living, rivalOf, seenBy, slotOfRank } from "./true-cell.fixture";

const ORGANISMS = BALANCE.world.organisms;
const SURFACE = ZONE_COUNT - 1;
const WORLDS = [1, 11, 22, 27, 88, 4242];

describe("deux places n'ont jamais la même case", () => {
  it("dans chaque zone de chaque monde : toutes différentes, dans la zone, assez écartées", () => {
    const apart = BALANCE.ocean.move.clearance;
    for (const world of WORLDS) {
      for (let zone = 0; zone < ZONE_COUNT; zone += 1) {
        const cells = Array.from({ length: ORGANISMS }, (_, slot) => cellIn(world, slot, zone));
        expect(new Set(cells.map(({ x, y }) => `${String(x)}:${String(y)}`)).size).toBe(ORGANISMS);
        for (const cell of cells) expect(zoneAt(cell.x, cell.y)).toBe(zone);
        const least = cells.reduce(
          (nearest, one, index) =>
            cells
              .slice(index + 1)
              .reduce(
                (least, two) => Math.min(least, Math.hypot(one.x - two.x, one.y - two.y)),
                nearest,
              ),
          Number.POSITIVE_INFINITY,
        );
        expect(least).toBeGreaterThanOrEqual(apart);
      }
    }
  });

  it("seules les places en trop bougent, et de quelques cases seulement", () => {
    for (const world of WORLDS) {
      for (let zone = 0; zone < ZONE_COUNT; zone += 1) {
        const before = ringCells(world, zone);
        for (let slot = 0; slot < ORGANISMS; slot += 1) {
          const rank = rankOf(world, slot);
          const old = before[rank % before.length];
          if (old === undefined) throw new Error("case attendue");
          const cell = cellIn(world, slot, zone);
          if (rank < before.length) expect(cell).toEqual(old);
          else expect(cellDistance(cell, old)).toBeLessThanOrEqual(3);
        }
      }
    }
  });

  it("la mémoire vidée, les cases sont les mêmes", () => {
    const slot = slotOfRank(ORGANISMS - 1);
    const first = cellIn(27, slot, SURFACE);
    for (let world = 1000; world < 1080; world += 1) cellIn(world, 0, SURFACE);
    expect(cellIn(27, slot, SURFACE)).toEqual(first);
  });

  it("les deux joueurs qui se partageaient une case se voient l'un l'autre", () => {
    const shared = ringCells(27, SURFACE).length;
    expect(shared).toBeLessThan(ORGANISMS);
    for (let rank = shared; rank < ORGANISMS; rank += 1) {
      const one = living(slotOfRank(rank - shared), SURFACE);
      const two = living(slotOfRank(rank), SURFACE);
      const fromOne = rivalOf(oceanRivals(seenBy(one, two)), two);
      const fromTwo = rivalOf(oceanRivals(seenBy(two, one)), one);
      expect(fromOne).toMatchObject({ human: true, ...playerCell(two) });
      expect(fromTwo).toMatchObject({ human: true, ...playerCell(one) });
      expect(fromOne?.steps).toBe(fromTwo?.steps);
    }
  });
});
