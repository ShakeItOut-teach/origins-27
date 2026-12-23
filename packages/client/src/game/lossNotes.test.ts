import { MICRO } from "@o27/core";
import type { GameEvent } from "@o27/core";
import type { ResourceId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { firstNote, withLoss } from "./lossNotes";
import type { Loss } from "./lossNotes";

const back = (resource: ResourceId, lost: number): GameEvent => ({
  type: "expeditionReturned",
  at: 0,
  place: "h:0:0",
  resource,
  gained: 0,
  lost,
  cancelled: false,
});

describe("les notes de ce que la réserve n'a pas gardé", () => {
  it("deux récoltes débordent avant la fermeture : la même ressource s'additionne, deux ressources se lisent l'une après l'autre", () => {
    const events = [
      back("sugar", 40 * MICRO),
      back("bricks", 5 * MICRO),
      back("sugar", 2 * MICRO),
      back("bricks", MICRO - 1),
    ];
    const notes = events.reduce<readonly Loss[]>(withLoss, []);
    expect(notes).toEqual([
      { resource: "sugar", amount: 42 * MICRO },
      { resource: "bricks", amount: 5 * MICRO },
    ]);
    expect(firstNote(notes)?.resource).toBe("sugar");
    expect(firstNote(notes.slice(1))?.resource).toBe("bricks");
    expect(firstNote(notes.slice(2))).toBeNull();
  });

  it("rien n'a débordé : la même liste, donc aucun rendu de plus", () => {
    const notes: readonly Loss[] = [];
    expect(withLoss(notes, back("sugar", 0))).toBe(notes);
  });
});
