// Le départage du tournoi des APEX (ADR 0111, décision 8) : à égalité de points, celui qui a gagné
// leur rencontre, puis le premier sorti des eaux, puis la plus petite place. Sans hasard.
import { describe, expect, it } from "vitest";
import { partyOf } from "./hunt";
import { tournamentMeeting } from "./tournament";
import { crowded, entry } from "./tournament.fixture";
import { worldTournament } from "./tournament-world";

/** Un APEX sans cellules : seule son unité combat, et le dernier point va au premier sorti. */
const unit = (slot: number, attack: number, defense: number, landedAt: number) =>
  entry(slot, { troops: partyOf(), wall: 0, apex: { attack, defense }, landedAt });

describe("le départage de deux totaux égaux", () => {
  it("celui qui a gagné leur rencontre passe devant, même sorti des eaux après", () => {
    const first = unit(1, 5, 10, 100);
    const second = unit(2, 20, 8, 200);
    const third = unit(3, 9, 2, 300);
    expect(tournamentMeeting(second, first).points).toEqual([2, 1]);
    const world = worldTournament(crowded([first, second, third]));
    expect(world.standings.map((row) => [row.slot, row.points])).toEqual([
      [2, 4],
      [1, 4],
      [3, 1],
    ]);
    expect(world.champion?.slot).toBe(2);
  });

  it("trois ex aequo qui se battent en rond : le premier sorti des eaux, puis la place", () => {
    const one = unit(4, 30, 10, 100);
    const two = unit(5, 20, 50, 200);
    const three = unit(6, 60, 25, 300);
    const world = worldTournament(crowded([three, two, one]));
    expect(world.standings.map((row) => row.points)).toEqual([3, 3, 3]);
    expect(world.standings.map((row) => row.slot)).toEqual([4, 5, 6]);
    const twins = worldTournament(crowded([unit(8, 30, 10, 100), unit(7, 20, 50, 100)]));
    expect(twins.standings.map((row) => row.slot)).toEqual([7, 8]);
  });
});
