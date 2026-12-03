import { describe, expect, it } from "vitest";
import { romanRank } from "./roman";

describe("les rangs en chiffres romains", () => {
  it("numérote comme un sommaire, puis passe aux chiffres au-delà de la table", () => {
    expect([0, 1, 2, 3, 8, 11].map(romanRank)).toEqual(["I", "II", "III", "IV", "IX", "XII"]);
    expect(romanRank(12)).toBe("13");
  });
});
