import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DoneNote } from "../ui/DoneNote";
import { createPlayer } from "@o27/core";
import { doneNoteOf, stillDone } from "./doneNote";

const AT = 1_800_000_000_000;

describe("la note d'une recherche achevée", () => {
  it("une évolution exprimée donne sa note, avec son nouveau niveau", () => {
    const note = doneNoteOf({ type: "evolutionDone", at: AT, evolution: "venom", level: 3 });
    expect(note).toEqual({ kind: "evolution", evolution: "venom", level: 3 });
  });

  it("un rang de cellules filles acquis donne sa note (lot 3)", () => {
    expect(doneNoteOf({ type: "troopRankDone", at: AT, rank: 3 })).toEqual({
      kind: "rank",
      rank: 3,
    });
  });

  it("la note d'un rang le nomme, et dit que ses cellules filles peuvent naître", () => {
    const html = renderToStaticMarkup(
      createElement(DoneNote, {
        note: { kind: "rank", rank: 3 },
        lang: "fr",
        onClose: () => undefined,
      }),
    );
    expect(html).toContain('data-testid="rank-note"');
    expect(html).toContain("Niveau 3 des cellules filles acquis");
    expect(html).toContain("Ses cellules filles rejoignent la liste des naissances.");
  });

  it("une note que la partie ne confirme plus se tait", () => {
    const born = createPlayer(1, 0, 0);
    const level = { kind: "rank", rank: 3 } as const;
    const kept = [2, 3, 4].map((troopRank) => stillDone(level, { ...born, troopRank }));
    expect(kept).toEqual([null, level, level]);
    const venom = { kind: "evolution", evolution: "venom", level: 2 } as const;
    const shown = [1, 2].map((reached) =>
      stillDone(venom, { ...born, evolutions: { ...born.evolutions, venom: reached } }),
    );
    expect(shown).toEqual([null, venom]);
    expect(stillDone(null, born)).toBeNull();
  });

  it("un autre événement ne donne aucune note", () => {
    expect(doneNoteOf({ type: "harvested", at: AT, amount: 1 })).toBeNull();
  });

  it("la note nomme l'évolution et son niveau, et se ferme d'une croix nommée", () => {
    const html = renderToStaticMarkup(
      createElement(DoneNote, {
        note: { kind: "evolution", evolution: "venom", level: 3 },
        lang: "fr",
        onClose: () => undefined,
      }),
    );
    expect(html).toContain('data-testid="evolution-note"');
    expect(html).toContain("Évolution exprimée");
    expect(html).toContain("Niveau 3");
    expect(html).toContain('aria-label="Fermer"');
  });
});
