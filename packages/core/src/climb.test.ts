import { BALANCE, RESOURCE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  MICRO,
  applyOrder,
  cellDistance,
  cellIn,
  migrateArrival,
  oceanRivals,
  playerCell,
  zoneAt,
} from "./index";
import type { PlayerState } from "./index";
import { living, rivalOf, seenBy, slotOfRank } from "./true-cell.fixture";

function rich(state: PlayerState): PlayerState {
  const resources = Object.fromEntries(RESOURCE_IDS.map((id) => [id, 5_000 * MICRO]));
  return { ...state, resources: { ...state.resources, ...resources } };
}

function risen(state: PlayerState): PlayerState {
  const result = applyOrder(state, { type: "migrate" }, state.now);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}

describe("la case est déjà prise par un joueur qui s'est déplacé", () => {
  const climber = rich(living(slotOfRank(300), 0));
  const taken = cellIn(27, climber.slot, 1);
  const settled: PlayerState = { ...living(slotOfRank(10), 1), place: taken };

  it("en remontant, on s'installe à la case libre la plus proche, et les autres nous y voient", () => {
    const ready = seenBy(climber, settled);
    const up = risen(ready);
    const cell = playerCell(up);
    expect(up.zone).toBe(1);
    expect(zoneAt(cell.x, cell.y)).toBe(1);
    expect(cellDistance(cell, taken)).toBe(BALANCE.ocean.move.clearance);
    expect(migrateArrival(ready)).toEqual(cell);
    expect(rivalOf(oceanRivals(up), settled)).toMatchObject(taken);
    expect(rivalOf(oceanRivals(seenBy(settled, up)), up)).toMatchObject(cell);
  });

  it("rien de libre à dix cases : on arrive quand même à sa case habituelle", () => {
    const span = BALANCE.ocean.move.searchCells + 2;
    const crowd: PlayerState[] = [];
    let slot = 0;
    for (let dx = -span; dx <= span; dx += 2) {
      for (let dy = -span; dy <= span; dy += 2) {
        if (slot === climber.slot) slot += 1;
        crowd.push({ ...living(slot, 1), place: { x: taken.x + dx, y: taken.y + dy } });
        slot += 1;
      }
    }
    const up = risen(seenBy(climber, ...crowd));
    expect(up.zone).toBe(1);
    expect(playerCell(up)).toEqual(taken);
  });

  it("personne sur la case : la case habituelle, sans case propre", () => {
    const up = risen(climber);
    expect(up.place).toBeNull();
    expect(playerCell(up)).toEqual(taken);
  });

  it("déjà tous les deux sur la même case, ils se voient et se trouvent à un pas", () => {
    const both: PlayerState = { ...climber, zone: 1 };
    expect(playerCell(both)).toEqual(playerCell(settled));
    for (const [me, other] of [
      [both, settled],
      [settled, both],
    ] as const) {
      const rival = rivalOf(oceanRivals(seenBy(me, other)), other);
      expect(rival).toMatchObject({ human: true, steps: 1, ...taken });
    }
  });
});
