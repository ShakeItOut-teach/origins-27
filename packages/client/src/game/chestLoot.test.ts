import { MICRO, applyOrder, createPlayer } from "@o27/core";
import type { GameEvent, RewardChest } from "@o27/core";
import { describe, expect, it } from "vitest";
import { lootOf } from "./chestLoot";

const chest: RewardChest = {
  kind: "leviathan",
  at: 0,
  level: 0,
  sugar: 3 * MICRO,
  bricks: 0,
  proteins: MICRO,
  energy: 2,
  boosts: 1,
};

describe("ce qu'un coffre a donné", () => {
  it("un coffre gagné, lu dans ce que rend le moteur", () => {
    const state = { ...createPlayer(1, 0, 1000), tier: 4, chests: [chest] };
    const result = applyOrder(state, { type: "openReward", index: 0 }, 1000);
    expect(result.ok && lootOf(result.events)).toEqual({
      sugar: 3 * MICRO,
      bricks: 0,
      proteins: MICRO,
      energy: 2,
      boosts: 1,
    });
  });

  it("le coffre d'une quête compte en unités : il est remis en millionièmes", () => {
    const events = [
      { type: "chestOpened", at: 0, index: 0, challenge: false, loot: { sugar: 5, energy: 1 } },
    ] as unknown as GameEvent[];
    expect(lootOf(events)).toEqual({
      sugar: 5 * MICRO,
      bricks: 0,
      proteins: 0,
      energy: 1,
      boosts: 0,
    });
  });

  it("le cadeau d'alliance porte son énergie à part", () => {
    const loot = { sugar: MICRO, bricks: 0, proteins: 0 };
    const events = [{ type: "allianceGift", at: 0, loot, energy: 3 }] as unknown as GameEvent[];
    expect(lootOf(events)).toEqual({ ...loot, energy: 3, boosts: 0 });
  });

  it("rien d'ouvert : rien à montrer", () => {
    expect(lootOf([])).toBeNull();
  });
});
