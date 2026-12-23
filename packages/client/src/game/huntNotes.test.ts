import { advance, sortieAt } from "@o27/core";
import type { GameEvent } from "@o27/core";
import { describe, expect, it } from "vitest";
import { withHunt } from "./huntNotes";
import type { HuntNote } from "./huntNotes";
import { PREYS, at, hunt, sent, troopPlayer } from "./sorties.fixture";

const notesOf = (events: readonly GameEvent[]): readonly HuntNote[] =>
  events.reduce<readonly HuntNote[]>(withHunt, []);

describe("les notes des chasses rentrées", () => {
  it("deux chasses rentrées dans le même tic : les deux notes se lisent, l'une après l'autre", () => {
    const away = sent(troopPlayer(), hunt(0), hunt(1));
    const back = Math.max(
      ...[0, 1].map((index) => sortieAt(away, "hunt", at(PREYS, index))?.returnsAt ?? 0),
    );
    const { events } = advance(away, back);
    const returned = events.filter((event) => event.type === "huntReturned");
    expect(returned).toHaveLength(2);
    const notes = notesOf(events);
    expect(notes).toEqual(returned.map(({ won, gained, losses }) => ({ won, gained, losses })));
    expect(notes.slice(1)).toEqual([notes[1]]);
  });

  it("une chasse rappelée ne laisse aucune note", () => {
    const away = sent(troopPlayer(), hunt(0));
    const called = sent({ ...away, now: away.now + 1000 }, { type: "cancelHunt" });
    const { events } = advance(called, away.now + 60_000);
    expect(events.some((event) => event.type === "huntReturned")).toBe(true);
    expect(notesOf(events)).toEqual([]);
  });
});
