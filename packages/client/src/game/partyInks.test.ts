import { HERO_RARITIES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { partyInks, tonesOf } from "./partyInks";
import { readTokens } from "./tokenSheet.fixture";

const { value } = readTokens();

describe("les encres de la fête viennent des jetons (G-59)", () => {
  it("chaque rareté peint à sa propre teinte", () => {
    const firsts = HERO_RARITIES.map((rarity) => tonesOf(rarity, value)[0]);
    expect(new Set(firsts).size).toBe(HERO_RARITIES.length);
    for (const tone of firsts) expect(tone).toMatch(/^#[\da-f]{6}$/i);
  });

  it("le Mythique prend les cinq teintes de la signature", () => {
    expect(tonesOf("mythic", value)).toHaveLength(5);
    for (const tone of tonesOf("mythic", value)) expect(value("--signature")).toContain(tone);
  });

  it("sans signature lisible, il reste une encre", () => {
    expect(tonesOf("mythic", () => "bone")).toEqual(["bone"]);
  });

  it("l'os et l'encre sont ceux de la gravure", () => {
    expect(partyInks("rare", value)).toMatchObject({
      bone: value("--bone"),
      ink: value("--on-light"),
    });
  });
});
