// Les cellules filles encore fermées, telles que le Centrosome les montre sous cadenas
// (ADR 0131) : seulement une fois la recherche des niveaux ouverte, rangées par niveau, chaque
// niveau avec les organites à monter et sa recherche au Réticulum. Le moteur décide de tout.
import { BALANCE, TROOP_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { closedRanks, createPlayer, orderTier, pathOf, rankNeeds } from "./index";
import type { PlayerState } from "./index";

const T0 = 1_800_000_000_000;

function player(tier: number, troopRank: number): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  return { ...base, tier, troopRank };
}

const ofRank = (rank: number): string[] =>
  TROOP_IDS.filter((id) => BALANCE.troops[id].rank === rank && pathOf(id) === null);

describe("les cellules filles fermées (closedRanks, ADR 0131)", () => {
  it("avant que la recherche des niveaux s'ouvre, rien n'est montré (F-03)", () => {
    const before = orderTier("researchRank") - 1;
    expect(closedRanks(player(before, 1))).toEqual([]);
  });

  it("une fois ouverte : un niveau par rang pas encore acquis, dans l'ordre, avec ses cellules", () => {
    const state = player(orderTier("researchRank"), 1);
    const closed = closedRanks(state);
    expect(closed.map((level) => level.rank)).toEqual([2, 3, 4, 5]);
    for (const level of closed) {
      expect(level.troops).toEqual(ofRank(level.rank));
      expect(level.missing).toEqual(rankNeeds(state, level.rank));
      expect(level.endsAt).toBeNull();
    }
  });

  it("les cellules des branches (les 27 chemins) n'y sont jamais : leur branche les ouvre", () => {
    const closed = closedRanks(player(12, 1));
    const all = closed.flatMap((level) => level.troops);
    expect(all.length).toBeGreaterThan(0);
    for (const id of all) expect(pathOf(id)).toBeNull();
  });

  it("le rang acquis n'est plus fermé ; la recherche en cours dit sa fin", () => {
    const state = { ...player(12, 2), rankResearch: { rank: 3, endsAt: T0 + 5_000 } };
    const closed = closedRanks(state);
    expect(closed.map((level) => level.rank)).toEqual([3, 4, 5]);
    expect(closed[0]?.endsAt).toBe(T0 + 5_000);
    expect(closed[1]?.endsAt).toBeNull();
  });

  it("tous les rangs acquis : plus rien de fermé", () => {
    expect(closedRanks(player(12, 1 + BALANCE.troopRanks.length))).toEqual([]);
  });
});
