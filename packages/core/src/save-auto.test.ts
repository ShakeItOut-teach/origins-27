import { describe, expect, it } from "vitest";
import { deserializeState, serializeState } from "./index";
import { SAVE_V50 } from "./saves-debut-sans-attente.fixture";
import { renumbered } from "./save-former.fixture";
import { SAVE_V49 } from "./saves-ligue.fixture";

const MINUTE = 60_000;

describe("l'exemple figé du début sans attente (B-20, ADR 0236)", () => {
  it("se relit et se réécrit à l'identique, l'heure offerte de plus et la récolte en attente", () => {
    const state = deserializeState(SAVE_V50);
    expect(state.startBoostMs).toBe(105 * MINUTE);
    expect(state.boostMs).toBe(225 * MINUTE);
    expect(state.autoHarvest).toBe(true);
    expect(state.autoNext).not.toBeNull();
    expect(serializeState(state)).toBe(renumbered(SAVE_V50, 50));
  });

  it("une partie d'avant n'attend aucune récolte", () => {
    expect(deserializeState(SAVE_V49).autoNext).toBeNull();
  });
});
