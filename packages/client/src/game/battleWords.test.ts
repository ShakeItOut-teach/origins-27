import { describe, expect, it } from "vitest";
import { lostFact } from "./battleWords";
import { line } from "./facts";

describe("les cellules perdues", () => {
  it("les cellules perdues s'accordent au nombre, en français comme en anglais", () => {
    const said = (lang: "fr" | "en"): string[] =>
      [0, 1, 2, 5].map((lost) => lostFact(lang, lost).label);
    expect(said("fr")).toEqual([
      "Aucune perte.",
      "1 cellule perdue",
      "2 cellules perdues",
      "5 cellules perdues",
    ]);
    expect(said("en")).toEqual(["No losses.", "1 cell lost", "2 cells lost", "5 cells lost"]);
  });

  it("le chiffre est signé, sauf zéro", () => {
    expect(lostFact("fr", 3).parts).toEqual([{ icon: line("fallen"), text: "−3" }]);
    expect(lostFact("fr", 0).parts).toEqual([{ icon: line("fallen"), text: "0" }]);
  });
});
