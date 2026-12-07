import {
  advance,
  createPlayer,
  DAY_MS,
  MICRO,
  partyOf,
  partyPower,
  partySize,
  raidOffer,
  reachableRivals,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { BALANCE } from "@o27/data";
import { MARGIN_PERCENT, raidParty, raidTarget } from "./raider";

const SEASON = 1_800_000_000_000;
const T0 = SEASON + DAY_MS + 3_600_000;

/** Un joueur du palier 5 avec ce nombre de chasseuses à la maison. */
function raider(hunters: number): PlayerState {
  const base = createPlayer(7, SEASON, T0, { worldSeed: 27, slot: 4 });
  return advance(
    {
      ...base,
      tier: 5,
      organelles: { ...base.organelles, mitochondrion: 1, vacuole: 5, nursery: 3 },
      resources: { sugar: 400 * MICRO, bricks: 200 * MICRO, proteins: 10 * MICRO },
      troops: { ...partyOf(), hunter: hunters },
    },
    T0,
  ).state;
}

describe("le rival que le robot choisit de piller", () => {
  it("sans armée, il n'attaque personne", () => {
    expect(raidTarget(raider(0), T0, new Set())).toBeNull();
  });

  it("avec une armée, il vise le plus gros butin, estimé sans connaître le caractère", () => {
    const state = raider(5_000);
    const chosen = raidTarget(state, T0, new Set())?.id ?? null;
    expect(chosen).not.toBeNull();
    const estimate = (id: string | null): number => {
      const rival = reachableRivals(state).find((entry) => entry.id === id);
      if (rival === undefined) throw new Error("rival attendu");
      const offer = raidOffer(state, { ...rival, character: "opportunist" }, T0);
      return offer.sugar + 2 * offer.bricks + 4 * offer.proteins;
    };
    for (const rival of reachableRivals(state)) {
      expect(estimate(chosen)).toBeGreaterThanOrEqual(estimate(rival.id));
    }
  });

  it("il ne retourne pas chez celui qui l'a battu", () => {
    const state = raider(5_000);
    const first = raidTarget(state, T0, new Set())?.id ?? null;
    if (first === null) throw new Error("une cible attendue");
    expect(raidTarget(state, T0, new Set([first]))?.id).not.toBe(first);
  });

  it("il n'envoie que la force et la place qu'il faut : le reste garde la maison", () => {
    const state = raider(5_000);
    const plan = raidTarget(state, T0, new Set());
    if (plan === null) throw new Error("une cible attendue");
    const rival = reachableRivals(state).find((entry) => entry.id === plan.id);
    if (rival === undefined) throw new Error("rival attendu");
    const offer = raidOffer(state, { ...rival, character: "opportunist" }, T0);
    expect(partyPower(plan.party, rival.kind)).toBeGreaterThanOrEqual(
      (offer.guard * MARGIN_PERCENT) / 100,
    );
    expect(partySize(plan.party)).toBeLessThan(5_000);
    const carry =
      partySize(plan.party) * BALANCE.troops.hunter.carry * BALANCE.rivals.raid.carryPerCell;
    expect(carry).toBeGreaterThanOrEqual(offer.sugar + 2 * offer.bricks + 4 * offer.proteins);
  });

  it("une armée trop petite part tout entière", () => {
    const state = raider(3);
    expect(raidParty(state, "soft", 1_000, 1_000)).toEqual({ ...partyOf(), hunter: 3 });
  });
});
