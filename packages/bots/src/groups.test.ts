import { DAY_MS, advance, applyOrder, createPlayer, partyOf, sortieSlots } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { bestDeposit, canGather, canSendGroup, isGathering, isOpenTarget } from "./groups";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 8 * DAY_MS;

function player(): PlayerState {
  const born = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const ready = { ...born, tier: 9, energy: BALANCE.energy.max, troops: partyOf({ hunter: 20 }) };
  return advance(ready, NOW).state;
}

function gather(state: PlayerState): { readonly state: PlayerState; readonly deposit: string } {
  const deposit = bestDeposit(state, NOW);
  if (deposit === null) throw new Error("gisement attendu");
  const result = applyOrder(state, { type: "gather", deposit }, NOW);
  if (!result.ok) throw new Error(result.error);
  return { state: result.state, deposit };
}

describe("les robots et les trois sorties (ADR 0161)", () => {
  it("deux récoltes vers deux gisements, puis la dernière place reste à un groupe", () => {
    const first = gather(player());
    expect(isGathering(first.state)).toBe(true);
    expect(isOpenTarget(first.state, first.deposit, NOW)).toBe(false);
    const second = gather(first.state);
    expect(second.deposit).not.toBe(first.deposit);
    expect(canGather(second.state)).toBe(false);
    expect(sortieSlots(second.state).free).toBe(1);
    expect(canSendGroup(second.state)).toBe(true);
  });

  it("sans énergie ou la réserve pleine, aucun gisement ne vaut le voyage", () => {
    const state = player();
    expect(bestDeposit({ ...state, energy: 0 }, NOW)).toBeNull();
    const full = { sugar: 1e15, bricks: 1e15, proteins: 1e15 };
    expect(bestDeposit({ ...state, resources: full }, NOW)).toBeNull();
  });
});
