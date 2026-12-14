import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DoneNote } from "../ui/DoneNote";
import { doneNoteOf } from "./doneNote";

const AT = 1_800_000_000_000;

describe("la note d'une recherche achevée", () => {
  it("une évolution exprimée donne sa note, avec son nouveau niveau", () => {
    const note = doneNoteOf({ type: "evolutionDone", at: AT, evolution: "venom", level: 3 });
    expect(note).toEqual({ kind: "evolution", evolution: "venom", level: 3 });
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
