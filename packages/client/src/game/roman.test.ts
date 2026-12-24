import { describe, expect, it } from "vitest";
import { chapterNumeral, roman, romanRank } from "./roman";

describe("les rangs en chiffres romains", () => {
  it("numérote comme un sommaire, puis passe aux chiffres au-delà de la table", () => {
    expect([0, 1, 2, 3, 8, 11].map(romanRank)).toEqual(["I", "II", "III", "IV", "IX", "XII"]);
    expect(romanRank(12)).toBe("13");
  });

  it("écrit tout nombre en chiffres romains", () => {
    expect([1, 4, 9, 13, 14, 19, 27].map(roman)).toEqual([
      "I",
      "IV",
      "IX",
      "XIII",
      "XIV",
      "XIX",
      "XXVII",
    ]);
  });

  it("les chapitres en chiffres romains", () => {
    expect([0, 1, 3, 4, 8, 9, 12].map(chapterNumeral)).toEqual([
      "I",
      "II",
      "IV",
      "V",
      "IX",
      "X",
      "XIII",
    ]);
  });
});
