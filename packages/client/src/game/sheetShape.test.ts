import { ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { sheetShape } from "./sheetShape";

describe("la forme de la fiche d'un organite", () => {
  it("le Centrosome bâti : tout l'écran, le bouton à la suite, son texte à la fin", () => {
    expect(sheetShape("nursery", 1)).toEqual({ full: true, pinned: false, roleFirst: false });
  });

  it("le Centrosome à bâtir garde la demi-fiche : il n'a pas encore de cellules filles", () => {
    expect(sheetShape("nursery", 0)).toEqual({ full: false, pinned: true, roleFirst: true });
  });

  it("tout autre organite : la demi-fiche, le bouton collé en bas, à tout niveau", () => {
    for (const id of ORGANELLE_IDS.filter((organelle) => organelle !== "nursery")) {
      for (const level of [0, 1, 12]) {
        expect(sheetShape(id, level)).toEqual({ full: false, pinned: true, roleFirst: true });
      }
    }
  });
});
