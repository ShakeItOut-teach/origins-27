import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  cellDistance,
  cellIn,
  createPlayer,
  guestCell,
  playerCell,
  ringCells,
  settleNewborn,
  withCrowd,
  zoneAt,
} from "./index";
import type { OceanCell, PlayerState } from "./index";
import { rivalFace } from "./rivals";
import { GUEST_SLOTS, living, seenBy } from "./true-cell.fixture";

const { organisms: ORGANISMS, guests: GUESTS } = BALANCE.world;
const { nearCells, farCells } = BALANCE.ocean.friend;
const SEASON = 1_800_000_000_000;

function newborn(slot: number, worldSeed = 27): PlayerState {
  return withCrowd(createPlayer(slot, SEASON, SEASON + 3_600_000, { worldSeed, slot }), {
    cards: [],
  });
}

function born(slot: number, friend: PlayerState, ...others: PlayerState[]): OceanCell {
  const cell = guestCell(seenBy(newborn(slot), friend, ...others), playerCell(friend));
  if (cell === null) throw new Error("case attendue");
  return cell;
}

describe("un invité naît près de son ami", () => {
  const friend = living(4, 0);

  it("les dix, de 25 à 60 cases de lui, chacun sur la sienne, dans les abysses", () => {
    expect([nearCells, farCells]).toEqual([25, 60]);
    const cells = GUEST_SLOTS.map((slot) => born(slot, friend));
    expect(new Set(cells.map(({ x, y }) => `${String(x)}:${String(y)}`)).size).toBe(GUESTS);
    for (const cell of cells) {
      expect(zoneAt(cell.x, cell.y)).toBe(0);
      expect(cellDistance(playerCell(friend), cell)).toBeGreaterThanOrEqual(nearCells);
      expect(cellDistance(playerCell(friend), cell)).toBeLessThanOrEqual(farCells);
    }
  });

  it("autour de la vraie case de l'ami, s'il s'est déplacé", () => {
    const far = { ...friend, place: cellIn(27, 71, 0) };
    expect(cellDistance(playerCell(friend), playerCell(far))).toBeGreaterThan(farCells);
    const distance = cellDistance(playerCell(far), born(503, far));
    expect(distance).toBeGreaterThanOrEqual(nearCells);
    expect(distance).toBeLessThanOrEqual(farCells);
  });

  it("une case prise est sautée pour la suivante", () => {
    const wanted = born(503, friend);
    const squatter = { ...living(77, 0), place: { x: wanted.x + 1, y: wanted.y } };
    const next = born(503, friend, squatter);
    expect(next).not.toEqual(wanted);
    expect(cellDistance(playerCell(friend), next)).toBeGreaterThanOrEqual(nearCells);
    expect(cellDistance(playerCell(friend), next)).toBeLessThanOrEqual(farCells);
  });

  it("rien de libre à soixante cases : la plus proche au-delà", () => {
    const home = playerCell(friend);
    const mine = ringCells(27, 0).filter(
      (_, index) => index >= ORGANISMS && index % GUESTS === 503 % GUESTS,
    );
    const inside = mine.filter((cell) => cellDistance(home, cell) <= farCells);
    const beyond = mine.filter((cell) => cellDistance(home, cell) > farCells);
    const crowd = inside.map((place, index) => ({ ...living(100 + index, 0), place }));
    const distance = cellDistance(home, born(503, friend, ...crowd));
    expect(inside.length).toBeGreaterThan(0);
    expect(distance).toBe(Math.min(...beyond.map((cell) => cellDistance(home, cell))));
  });

  it("un ami déjà monté, ou une place ordinaire : aucune case choisie", () => {
    expect(guestCell(newborn(503), playerCell(living(4, 1)))).toBeNull();
    expect(guestCell(newborn(7), playerCell(friend))).toBeNull();
  });

  it("un numéro hors de l'océan : aucune case choisie, aucun visage", () => {
    expect(guestCell(newborn(ORGANISMS + GUESTS), playerCell(friend))).toBeNull();
    expect(rivalFace(seenBy(friend), "o:600")).toBeNull();
  });

  it("dans huit mondes et autour de quarante joueurs, jamais à moins de 25 cases", () => {
    for (const world of [1, 11, 22, 33, 44, 55, 66, 88]) {
      for (let host = 0; host < ORGANISMS; host += 100) {
        const home = cellIn(world, host, 0);
        for (const slot of GUEST_SLOTS) {
          const cell = guestCell(newborn(slot, world), home);
          if (cell === null) throw new Error("case attendue");
          expect(cellDistance(home, cell)).toBeGreaterThanOrEqual(nearCells);
        }
      }
    }
  });
});

describe("la naissance choisit la case et s'y installe d'un seul geste", () => {
  const friend = living(4, 0);

  it("libre : la case choisie", () => {
    const state = settleNewborn(seenBy(newborn(503), friend), playerCell(friend));
    expect(state.place).toEqual(born(503, friend));
  });

  it("prise par un autre : une autre case, jamais à moins de 25 cases de l'ami", () => {
    const wanted = born(503, friend);
    const home = { x: wanted.x - nearCells, y: wanted.y };
    const host = { ...friend, place: home };
    expect(born(503, host)).toEqual(wanted);
    const squatter = { ...living(77, 0), place: wanted };
    const state = settleNewborn(seenBy(newborn(503), host, squatter), home);
    expect(state.place).not.toEqual(wanted);
    expect(cellDistance(home, playerCell(state))).toBeGreaterThanOrEqual(nearCells);
  });

  it("sans ami, ou l'ami déjà monté : sa case habituelle, sans rien écrire", () => {
    for (const near of [undefined, playerCell(living(4, 1))]) {
      const state = settleNewborn(newborn(503), near);
      expect(state.place).toBeNull();
      expect(playerCell(state)).toEqual(cellIn(27, 503, 0));
    }
  });
});
