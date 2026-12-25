import { BALANCE, HEROES } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  WORLD_PLACES,
  arrivalBeside,
  cellDistance,
  cellIn,
  createPlayer,
  friendCell,
  friendPlaces,
  guestCell,
  playerCell,
  settleNewborn,
  welcomeInvitee,
  withCrowd,
} from "./index";
import type { PlayerState } from "./index";
import { GUEST_SLOTS, living, seenBy } from "./true-cell.fixture";

const { nearCells, farCells } = BALANCE.ocean.friend;
const SEASON = 1_800_000_000_000;
const visitor = withCrowd(
  createPlayer(1, SEASON, SEASON + 3_600_000, { worldSeed: 27, slot: WORLD_PLACES }),
  { cards: [] },
);
const from = (friend: PlayerState, slot: number) =>
  cellDistance(playerCell(friend), cellIn(27, slot, friend.zone));
const wished = (friend: PlayerState, seed = 5, ...others: PlayerState[]) =>
  friendPlaces(seenBy(visitor, friend, ...others), friend.slot, seed);

describe("les places où peut naître un ami invité", () => {
  it.each([0, 1, 2, 3])("toutes les places ordinaires, sauf la sienne, zone %i", (zone) => {
    const friend = living(4, zone);
    const { near, others, guests } = wished(friend);
    expect(near.length).toBeGreaterThan(0);
    expect([...near, ...others, friend.slot].sort((a, b) => a - b)).toEqual(
      Array.from({ length: BALANCE.world.organisms }, (_, slot) => slot),
    );
    expect([...guests].sort((a, b) => a - b)).toEqual(GUEST_SLOTS);
  });

  it.each([0, 1, 2, 3])("d'abord celles de 25 à 60 cases, dans la zone %i de l'ami", (zone) => {
    const friend = living(4, zone);
    const { near, others } = wished(friend);
    for (const slot of near) {
      expect(from(friend, slot)).toBeGreaterThanOrEqual(nearCells);
      expect(from(friend, slot)).toBeLessThanOrEqual(farCells);
    }
    const beyond = others.map((slot) => from(friend, slot));
    const firstTooNear = beyond.findIndex((distance) => distance < nearCells);
    const far = beyond.slice(0, firstTooNear);
    const close = beyond.slice(firstTooNear);
    expect(far.every((distance) => distance > farCells)).toBe(true);
    expect(far).toEqual([...far].sort((a, b) => a - b));
    expect(close.every((distance) => distance < nearCells)).toBe(true);
    expect(close).toEqual([...close].sort((a, b) => b - a));
  });

  it("mélangées par la graine seule", () => {
    const friend = living(4, 0);
    expect(wished(friend, 5)).toEqual(wished(friend, 5));
    expect(wished(friend, 6).near).not.toEqual(wished(friend, 5).near);
    expect(new Set(wished(friend, 6).near)).toEqual(new Set(wished(friend, 5).near));
  });

  it("autour de la vraie case de l'ami, s'il s'est déplacé", () => {
    const friend = { ...living(4, 0), place: cellIn(27, 71, 0) };
    expect(from(living(4, 0), 71)).toBeGreaterThan(farCells);
    const { near } = wished(friend);
    expect(near.every((slot) => from(friend, slot) <= farCells)).toBe(true);
    expect(near.length).toBeGreaterThan(0);
  });

  it("une case prise par un joueur déplacé passe après les autres", () => {
    const friend = living(4, 0);
    const taken = wished(friend).near[0];
    if (taken === undefined) throw new Error("place attendue");
    const far = [...wished(friend).others].find((slot) => from(friend, slot) > farCells) ?? 0;
    const squatter = { ...living(far, 0), place: cellIn(27, taken, 0) };
    const { near, others } = wished(friend, 5, squatter);
    expect(near).not.toContain(taken);
    const closest = others
      .map((slot) => from(friend, slot))
      .findIndex((cells) => cells < nearCells);
    expect(others.indexOf(taken)).toBeGreaterThanOrEqual(0);
    expect(others.indexOf(taken)).toBeLessThan(closest);
  });

  it("d'abord les numéros d'invités qui ont une case de 25 à 60", () => {
    const friend = living(4, 0);
    const cellOf = (slot: number, ...others: PlayerState[]) =>
      guestCell({ ...seenBy(visitor, friend, ...others), slot }, playerCell(friend));
    const crowd: PlayerState[] = [];
    for (;;) {
      const cell = cellOf(500, ...crowd);
      if (cell === null) throw new Error("case attendue");
      if (cellDistance(playerCell(friend), cell) > farCells) break;
      crowd.push({ ...living(10 + crowd.length, 0), place: cell });
    }
    expect(wished(friend).guests).toEqual(GUEST_SLOTS);
    expect(wished(friend, 5, ...crowd).guests).toEqual([...GUEST_SLOTS.slice(1), 500]);
  });

  it("un ami sans vitrine compte à sa case de naissance", () => {
    const alone = withCrowd(visitor, { cards: [] });
    expect(friendCell(alone, 4)).toEqual(cellIn(27, 4, 0));
    expect(friendCell(seenBy(visitor, living(4, 2)), 4)).toMatchObject(cellIn(27, 4, 2));
    expect(friendPlaces(alone, 4, 5)).toEqual(wished(living(4, 0)));
  });

  it("la première place voulue tient sa distance une fois l'ami installé", () => {
    for (const slot of [4, 99, 250, 499]) {
      const friend = living(slot, 0);
      const { near } = wished(friend);
      const newborn = { ...seenBy(visitor, friend), slot: near[0] ?? -1 };
      const { place } = settleNewborn(newborn, friendCell(newborn, slot));
      expect(place).toBeNull();
      expect(from(friend, newborn.slot)).toBeGreaterThanOrEqual(nearCells);
    }
  });
});

describe("la distance d'une arrivée", () => {
  it.each([
    [nearCells - 1, "close"],
    [nearCells, "near"],
    [farCells, "near"],
    [farCells + 1, "far"],
  ])("à %i cases de l'ami : %s", (distance, arrival) => {
    const friend = living(4, 0);
    const { x, y } = playerCell(friend);
    const newborn = { ...seenBy(visitor, friend), slot: 9, place: { x: x + distance, y } };
    expect(arrivalBeside(newborn, 4)).toBe(arrival);
  });
});

describe("le coffre de l'invité", () => {
  it("un coffre ordinaire de plus que les dix de l'arrivée", () => {
    const { heroes } = welcomeInvitee(visitor);
    expect(heroes).toEqual({ ...visitor.heroes, chests: visitor.heroes.chests + 1 });
    expect(heroes.arrival).toBe(HEROES.arrivalChests);
  });
});
