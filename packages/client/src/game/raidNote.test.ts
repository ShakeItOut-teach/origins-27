import { MICRO, orderTier } from "@o27/core";
import type { GameEvent } from "@o27/core";
import { FIRST_ATTACKABLE_TIER } from "@o27/data";
import { afterEach, describe, expect, it } from "vitest";
import { countGesturesOn, pendingGestures } from "./gestures";
import { countNewFoe, raidResult } from "./raidNote";

const BOOST_TIER = orderTier("useBoost");

function returned(won: boolean, boosts: number): Extract<GameEvent, { type: "raidReturned" }> {
  return {
    type: "raidReturned",
    at: 1_000,
    rival: "o:3",
    won,
    gained: { sugar: 1_240 * MICRO, bricks: MICRO - 1, proteins: 45 * MICRO },
    lost: 0,
    losses: 4,
    boosts,
    cancelled: false,
  };
}

describe("le bandeau d'une attaque rentrée", () => {
  it("ne montre que les ressources rapportées d'au moins une unité", () => {
    const note = raidResult(returned(true, 0), BOOST_TIER);
    expect(note.gained).toEqual([
      { id: "sugar", amount: 1_240 * MICRO },
      { id: "proteins", amount: 45 * MICRO },
    ]);
    expect(note.losses).toBe(4);
  });

  it("une attaque perdue ne rapporte rien à montrer", () => {
    expect(raidResult(returned(false, 0), BOOST_TIER).gained).toEqual([]);
  });

  it("dit le nombre d'accélérateurs réellement gagnés", () => {
    expect(raidResult(returned(true, 1), BOOST_TIER).boosts).toBe(1);
    expect(raidResult(returned(true, 2), BOOST_TIER).boosts).toBe(2);
  });

  it("ne montre aucun accélérateur avant son palier", () => {
    for (let tier = FIRST_ATTACKABLE_TIER; tier < BOOST_TIER; tier += 1) {
      expect(raidResult(returned(true, 1), tier).boosts).toBe(0);
    }
  });

  it("compte les accélérateurs annoncés, et rien sans accélérateur", () => {
    const items = new Map<string, string>();
    const storage = {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => {
        items.set(key, value);
      },
    };
    countGesturesOn(storage);
    countNewFoe(raidResult(returned(true, 0), BOOST_TIER));
    expect(pendingGestures(storage)).toEqual({});
    const note = raidResult(returned(true, 1), BOOST_TIER);
    expect(countNewFoe(note)).toBe(note);
    countNewFoe(raidResult(returned(true, 1), BOOST_TIER - 1));
    expect(pendingGestures(storage)).toEqual({ newFoeBoost: 1 });
  });
});

afterEach(() => {
  countGesturesOn(null);
});
