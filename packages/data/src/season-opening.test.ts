import { describe, expect, it } from "vitest";
import { SEASON_CLOSING, SEASON_OPENING, SeasonOpeningSchema } from "./index";

describe("l'ouverture d'une saison neuve", () => {
  it("les copies restent aussi longtemps que les parties figées, jamais moins de trente jours", () => {
    expect(SEASON_OPENING.keepDays).toBe(SEASON_CLOSING.keepDays);
    expect(SeasonOpeningSchema.safeParse({ ...SEASON_OPENING, keepDays: 29 }).success).toBe(false);
  });

  it("aucune graine n'est proposée deux fois, et il y en a au moins une", () => {
    expect(new Set(SEASON_OPENING.worldSeeds).size).toBe(SEASON_OPENING.worldSeeds.length);
    for (const worldSeeds of [[], [0], [1.5], [2_147_483_648]]) {
      expect(SeasonOpeningSchema.safeParse({ ...SEASON_OPENING, worldSeeds }).success).toBe(false);
    }
  });
});
