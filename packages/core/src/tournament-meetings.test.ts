// Les rencontres d'un APEX (ADR 0111, spécification du tournoi, partie 11) : la page du tournoi
// montre au joueur ses rencontres, une par adversaire. Elles se recalculent depuis les entrées
// gardées, et donnent exactement les points du classement du monde.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { partyOf } from "./hunt";
import { crowded, entry } from "./tournament.fixture";
import { apexMeetings, worldTournament } from "./tournament-world";

function field(count: number) {
  return Array.from({ length: count }, (_, index) =>
    entry(index * 2 + 3, {
      troops: partyOf({ hunter: 80 + ((index * 29) % 9) * 30, guardian: (index * 5) % 4 }),
      apex: { attack: (index * 11) % 7, defense: (index * 3) % 5 },
      landedAt: 500 + ((index * 13) % 4),
    }),
  );
}

describe("les rencontres d'un APEX", () => {
  it("une par adversaire, de son point de vue, par place croissante", () => {
    const entries = field(6);
    const mine = entries[2];
    if (mine === undefined) throw new Error("entrée perdue");
    const meetings = apexMeetings(crowded(entries), mine.slot);
    expect(meetings).toHaveLength(5);
    expect(meetings.map((one) => one.slots[0])).toEqual([1, 1, 1, 1, 1].map(() => mine.slot));
    const others = meetings.map((one) => one.slots[1]);
    expect(others).toEqual([...others].sort((a, b) => a - b));
  });

  it("donnent exactement ses points au classement du monde", () => {
    fc.assert(
      fc.property(fc.integer({ min: 2, max: 9 }), (count) => {
        const input = crowded(field(count));
        const world = worldTournament(input);
        for (const row of world.standings) {
          const meetings = apexMeetings(input, row.slot);
          expect(meetings.reduce((sum, one) => sum + one.points[0], 0)).toBe(row.points);
          expect(meetings.filter((one) => one.points[0] >= 2)).toHaveLength(row.won);
        }
      }),
      { numRuns: 12 },
    );
  });

  it("comptent les organismes simulés quand ils jouent", () => {
    const mine = entry(499, { troops: partyOf({ hunter: 5000 }) });
    const input = { entries: [mine], worldSeed: 27, seasonStart: 0, humanSlots: [499] };
    const world = worldTournament(input);
    const meetings = apexMeetings(input, 499);
    expect(world.simulated).toBe(true);
    expect(meetings).toHaveLength(world.standings.length - 1);
    expect(meetings.reduce((sum, one) => sum + one.points[0], 0)).toBe(
      world.standings.find((row) => row.slot === 499)?.points,
    );
  });

  it("aucune pour une place qui n'est pas au tournoi", () => {
    expect(apexMeetings(crowded(field(4)), 1)).toEqual([]);
  });
});
