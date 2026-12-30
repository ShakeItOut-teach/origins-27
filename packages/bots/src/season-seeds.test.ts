import { SEASON_OPENING } from "@o27/data";
import { expect, it } from "vitest";
import { MONDES } from "../mondes/saison";

it("les graines d'une saison neuve sont celles des mondes que l'équilibrage rejoue", () => {
  const ascending = (one: number, other: number): number => one - other;
  expect([...SEASON_OPENING.worldSeeds].sort(ascending)).toEqual(
    MONDES.map(({ worldSeed }) => worldSeed).sort(ascending),
  );
});
