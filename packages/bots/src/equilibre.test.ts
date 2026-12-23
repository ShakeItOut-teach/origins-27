import { createPlayer, newHeroes, tournamentEntry, troopForce } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, HEROES, ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { heroShares } from "./equilibre";

const T0 = 1_800_000_000_000;
const STRONG = { level: 30, stars: 5, experience: 0 };

function balancedArmy(): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  const all = ORGANELLE_IDS.map((id) => [id, BALANCE.apex.allBuildingsLevel] as const);
  return {
    ...base,
    tier: BALANCE.apex.tier,
    organelles: { ...base.organelles, ...Object.fromEntries(all) },
    apex: { endsAt: T0, place: 1 },
    troops: { ...base.troops, hunter: 500, guardian: 500 },
    heroes: {
      ...newHeroes(),
      owned: { "heros-megalodon": STRONG, "heros-ammonite": STRONG },
      offense: "heros-megalodon",
      defense: "heros-ammonite",
    },
  };
}

function forceWithoutApex(state: PlayerState): number {
  const entry = tournamentEntry(state);
  if (entry === null) throw new Error("entrée attendue");
  const cells = troopForce(state);
  return (
    (cells.attack + (entry.hero?.attack ?? 0)) * (100 + entry.attackPercent) +
    (cells.defense + entry.wall + (entry.hero?.defense ?? 0)) * (100 + entry.defensePercent)
  );
}

describe("ce que pèsent les héros au tournoi (ADR 0145, ADR 0170)", () => {
  it("heroShares : sans héros, les autres bonus de défense ne bougent pas", () => {
    const state = balancedArmy();
    const none = { ...state, heroes: { ...state.heroes, offense: null, defense: null } };
    const { total } = heroShares(state);
    expect(total).toBeCloseTo((1 - forceWithoutApex(none) / forceWithoutApex(state)) * 100);
    expect(total).toBeGreaterThan(HEROES.maxArmySharePercent - 2);
    expect(total).toBeLessThanOrEqual(HEROES.maxArmySharePercent);
  });
});
