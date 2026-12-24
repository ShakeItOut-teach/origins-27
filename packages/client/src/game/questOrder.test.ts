import { createPlayer, drawQuests } from "@o27/core";
import type { Quest } from "@o27/core";
import { describe, expect, it } from "vitest";
import { readyFirst, rowsIn } from "./questOrder";

const drawn = drawQuests({ ...createPlayer(7, 0, 1000), tier: 8 }, 0).items;
const quest = (at: number, patch: Partial<Quest>): Quest => {
  const base = drawn[at];
  if (base === undefined) throw new Error("quête absente");
  return { ...base, ...patch };
};
const done = (at: number, claimed = false): Quest => {
  const { target } = quest(at, {});
  return quest(at, { progress: target, claimed });
};

describe("les quêtes finies d'abord (ADR 0177)", () => {
  it("celles à prendre passent en tête, chacune garde son numéro pour l'ordre envoyé", () => {
    const quests = [
      quest(0, { progress: 0 }),
      done(1, true),
      done(2),
      quest(3, { progress: 0 }),
      done(4),
    ];
    expect(readyFirst(quests)).toEqual([2, 4, 0, 1, 3]);
    expect(rowsIn(readyFirst(quests), quests).map((row) => row.index)).toEqual([2, 4, 0, 1, 3]);
    expect(rowsIn(readyFirst(quests), quests)[0]?.quest).toBe(quests[2]);
  });

  it("un ordre plus long que la liste ne montre pas de ligne vide", () => {
    expect(rowsIn([0, 1, 9], drawn.slice(0, 2)).map((row) => row.index)).toEqual([0, 1]);
  });
});
