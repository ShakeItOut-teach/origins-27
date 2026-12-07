// Ce que le robot compte en lisant les événements du jeu (tally.ts).
import { describe, expect, it } from "vitest";
import { countEvents, emptyTally } from "./tally";

const raid = (won: boolean, cancelled = false) => ({ type: "raidReturned", won, cancelled });
const hunt = (won: boolean, cancelled = false) => ({ type: "huntReturned", won, cancelled });

describe("le comptage du robot", () => {
  it("note la seconde de la première attaque d'un rival, repoussée ou subie, puis ne la change plus", () => {
    const tally = emptyTally();
    countEvents(tally, [{ type: "raidReturned" }], 10);
    expect(tally.firstAttackSeconds).toBeNull();
    countEvents(tally, [{ type: "attackRepelled" }], 40);
    countEvents(tally, [{ type: "attackSuffered" }, { type: "attackSuffered" }], 90);
    expect(tally.firstAttackSeconds).toBe(40);
    expect(tally.attacksRepelled).toBe(1);
    expect(tally.attacksSuffered).toBe(2);
  });

  it("une attaque subie la première est notée aussi", () => {
    const tally = emptyTally();
    countEvents(tally, [{ type: "attackSuffered" }], 7);
    expect(tally.firstAttackSeconds).toBe(7);
  });

  it("une attaque annulée ne compte pas et ne note pas de premier combat rendu", () => {
    const tally = emptyTally();
    countEvents(tally, [raid(true, true), raid(false, true)], 5);
    expect(tally.firstRaidResultSeconds).toBeNull();
    expect(tally.raidsWon + tally.raidsLost).toBe(0);
  });

  it("une attaque rendue, gagnée ou perdue, note la seconde du premier combat rendu", () => {
    const tally = emptyTally();
    countEvents(tally, [raid(false)], 120);
    countEvents(tally, [raid(true)], 300);
    expect(tally.firstRaidResultSeconds).toBe(120);
    expect(tally.raidsLost).toBe(1);
    expect(tally.raidsWon).toBe(1);
  });

  it("compte les chasses, le butin et les coffres comme avant", () => {
    const tally = emptyTally();
    const events = [
      hunt(false),
      hunt(true, true),
      { type: "expeditionReturned", lost: 2_000_000, gained: 5_000_000 },
      { type: "chestOpened", challenge: true },
      { type: "chestOpened", challenge: false },
    ];
    countEvents(tally, events, 30);
    countEvents(tally, [hunt(true), hunt(true)], 60);
    expect(tally.huntsLost).toBe(1);
    expect(tally.firstHuntWonSeconds).toBe(60);
    expect(tally.lootLost).toBe(2_000_000);
    expect(tally.lootGained).toBe(5_000_000);
    expect(tally.chestsOpened).toBe(2);
    expect(tally.challengeChestsOpened).toBe(1);
  });
});
