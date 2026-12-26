import { ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { sheetShape } from "./sheetShape";

describe("la forme de la fiche d'un organite", () => {
  it("le Centrosome et le Spliceosome bâtis : tout l'écran, chacun son geste", () => {
    expect(sheetShape("nursery", 1)).toEqual({ full: true, gesture: "foldHelpCentrosome" });
    expect(sheetShape("spliceosome", 1)).toEqual({ full: true, gesture: "foldHelpSpliceosome" });
  });

  it("à bâtir, ils gardent la demi-fiche : rien à y faire encore", () => {
    for (const id of ["nursery", "spliceosome"] as const)
      expect(sheetShape(id, 0)).toEqual({ full: false, gesture: "legendSheet" });
  });

  it("tout autre organite : la demi-fiche, à tout niveau", () => {
    for (const id of ORGANELLE_IDS.filter((one) => one !== "nursery" && one !== "spliceosome")) {
      for (const level of [0, 1, 12]) {
        expect(sheetShape(id, level)).toEqual({
          full: false,
          gesture: "legendSheet",
        });
      }
    }
  });
});
