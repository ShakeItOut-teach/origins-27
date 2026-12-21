import { partyOf } from "@o27/core";
import { describe, expect, it } from "vitest";
import { MARCH_MAX, marchTroops } from "./cutTrips";

describe("les sortes d'un groupe en route", () => {
  it("les plus nombreuses d'abord, l'ordre du jeu à égalité, les absentes tues", () => {
    const party = { ...partyOf(), hunter: 5, armored: 9, swift: 2, toxic: 1 };
    expect(marchTroops(party)).toEqual(["armored", "hunter", "swift", "toxic"]);
    expect(marchTroops(partyOf())).toEqual([]);
  });

  it("au plus trois silhouettes par groupe (charte G-54)", () => {
    expect(MARCH_MAX).toBe(3);
  });
});
