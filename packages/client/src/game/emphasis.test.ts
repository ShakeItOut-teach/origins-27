import { en, fr } from "@o27/data";
import { describe, expect, it } from "vitest";
import { emphasisParts } from "./emphasis";

describe("le mot appuyé d'un texte, entre deux astérisques", () => {
  it("coupe le texte autour du mot appuyé", () => {
    expect(emphasisParts("être *le* plus fort.")).toEqual([
      { text: "être ", strong: false },
      { text: "le", strong: true },
      { text: " plus fort.", strong: false },
    ]);
  });

  it("coupe le texte autour de deux mots appuyés", () => {
    expect(emphasisParts("un *a* et *b* fin")).toEqual([
      { text: "un ", strong: false },
      { text: "a", strong: true },
      { text: " et ", strong: false },
      { text: "b", strong: true },
      { text: " fin", strong: false },
    ]);
  });

  it("un texte sans astérisque reste entier", () => {
    expect(emphasisParts("Un jeu où seul le talent compte.")).toEqual([
      { text: "Un jeu où seul le talent compte.", strong: false },
    ]);
  });

  it("un astérisque seul ne met rien en valeur et ne se perd pas", () => {
    expect(emphasisParts("un * seul")).toEqual([{ text: "un * seul", strong: false }]);
  });

  it("le premier paragraphe de l'objectif appuie un seul mot, en français et en anglais", () => {
    expect(emphasisParts(fr["arrival.pitchStrongest"]).filter((part) => part.strong)).toEqual([
      { text: "LE", strong: true },
    ]);
    expect(emphasisParts(en["arrival.pitchStrongest"]).filter((part) => part.strong)).toEqual([
      { text: "THE", strong: true },
    ]);
  });
});
