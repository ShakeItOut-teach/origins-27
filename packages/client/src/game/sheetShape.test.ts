import { ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { sheetShape } from "./sheetShape";

describe("la forme de la fiche d'un organite", () => {
  it("le Centrosome bâti : tout l'écran, son bouton dans la suite", () => {
    expect(sheetShape("nursery", 1)).toEqual({
      full: true,
      pinned: false,
      gesture: "foldHelpCentrosome",
    });
  });

  it("le Centrosome à bâtir garde la demi-fiche : il n'a pas encore de cellules filles", () => {
    expect(sheetShape("nursery", 0)).toEqual({
      full: false,
      pinned: true,
      gesture: "legendSheet",
    });
  });

  it("tout autre organite : la demi-fiche, le bouton collé en bas, à tout niveau", () => {
    for (const id of ORGANELLE_IDS.filter((organelle) => organelle !== "nursery")) {
      for (const level of [0, 1, 12]) {
        expect(sheetShape(id, level)).toEqual({
          full: false,
          pinned: true,
          gesture: "legendSheet",
        });
      }
    }
  });

  it("le Centrosome bâti compte son propre geste, toute autre fiche celui des fiches", () => {
    for (const id of ORGANELLE_IDS)
      for (const level of [0, 1, 12])
        expect(sheetShape(id, level).gesture, `${id} ${String(level)}`).toBe(
          id === "nursery" && level > 0 ? "foldHelpCentrosome" : "legendSheet",
        );
  });
});
