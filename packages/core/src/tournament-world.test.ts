// Le classement d'un monde au tournoi des APEX (ADR 0111) : chaque APEX rencontre chaque autre une
// fois ; le classement ne dépend que des entrées, jamais de leur ordre.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { partyOf } from "./hunt";
import { tournamentMeeting } from "./tournament";
import { entry } from "./tournament.fixture";
import { worldTournament } from "./tournament-world";

/** Des APEX de forces différentes : la place règle l'armée. */
function field(count: number) {
  return Array.from({ length: count }, (_, index) =>
    entry(index * 3 + 1, {
      troops: partyOf({ hunter: 100 + ((index * 37) % 11) * 40, guardian: (index * 13) % 7 }),
      landedAt: 1_000 + ((index * 7) % 5),
    }),
  );
}

describe("le classement d'un monde", () => {
  it("sans APEX : personne", () => {
    const world = worldTournament({ entries: [] });
    expect(world.standings).toEqual([]);
    expect(world.champion).toBeNull();
    expect(world.meetings).toBe(0);
  });

  it("chaque paire se rencontre une fois, et chaque rencontre donne trois points", () => {
    const world = worldTournament({ entries: field(9) });
    expect(world.meetings).toBe((9 * 8) / 2);
    expect(world.standings.reduce((sum, row) => sum + row.points, 0)).toBe(3 * world.meetings);
    expect(world.standings.map((row) => row.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("les points sont ceux des rencontres", () => {
    const entries = field(4);
    const world = worldTournament({ entries });
    for (const row of world.standings) {
      const mine = entries.find((one) => one.slot === row.slot);
      if (mine === undefined) throw new Error("entrée perdue");
      const points = entries
        .filter((other) => other.slot !== mine.slot)
        .reduce((sum, other) => sum + tournamentMeeting(mine, other).points[0], 0);
      expect(row.points).toBe(points);
    }
  });

  it("le plus de points passe devant", () => {
    const world = worldTournament({ entries: field(12) });
    for (let index = 1; index < world.standings.length; index++) {
      const before = world.standings[index - 1];
      const after = world.standings[index];
      expect(before?.points ?? 0).toBeGreaterThanOrEqual(after?.points ?? 0);
    }
  });

  it("ne dépend pas de l'ordre des entrées", () => {
    const entries = field(10);
    const reference = worldTournament({ entries });
    fc.assert(
      fc.property(fc.shuffledSubarray(entries, { minLength: 10, maxLength: 10 }), (shuffled) => {
        expect(worldTournament({ entries: shuffled })).toEqual(reference);
      }),
      { numRuns: 30 },
    );
  });

  it("le meilleur APEX est le premier humain ; une place n'entre qu'une fois", () => {
    const entries = field(5);
    const world = worldTournament({ entries: [...entries, ...entries] });
    expect(world.standings).toHaveLength(5);
    expect(world.champion).toEqual(world.standings[0]);
  });

  it("un monde plein se compte d'un bloc (règle B-22)", () => {
    const world = worldTournament({ entries: field(500) });
    expect(world.meetings).toBe((500 * 499) / 2);
    expect(world.standings).toHaveLength(500);
  });
});
