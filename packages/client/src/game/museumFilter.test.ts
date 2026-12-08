import type { MuseumPlate } from "@o27/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NO_FILTER, filterPlates, plateSeasons, seasonLabel } from "./museumFilter";

const JAN = Date.UTC(2027, 0, 4);
const FEB = Date.UTC(2027, 1, 1);

function plate(season: number, lineage: string): MuseumPlate {
  return {
    season,
    name: "Espèce",
    cousin: "",
    rank: 3,
    of: 500,
    league: 1,
    lineage,
    place: lineage === "" ? 0 : 4,
    crisis: "",
  };
}

const PLATES = [plate(JAN, ""), plate(FEB, "mammal"), plate(FEB, "")];

describe("le filtre du Muséum (QV-17)", () => {
  it("sans filtre, tout ; par saison, celles de la saison ; par stade, sorties ou restées", () => {
    expect(filterPlates(PLATES, NO_FILTER)).toHaveLength(3);
    expect(filterPlates(PLATES, { season: FEB, stage: "all" })).toHaveLength(2);
    expect(filterPlates(PLATES, { season: null, stage: "land" })).toEqual([PLATES[1]]);
    expect(filterPlates(PLATES, { season: null, stage: "water" })).toEqual([PLATES[0], PLATES[2]]);
    expect(filterPlates(PLATES, { season: JAN, stage: "land" })).toEqual([]);
  });

  it("les saisons, de la plus récente à la plus ancienne, une seule fois chacune", () => {
    expect(plateSeasons(PLATES)).toEqual([FEB, JAN]);
    expect(plateSeasons([])).toEqual([]);
  });

  it("une saison se nomme par le mois et l'année de son début", () => {
    expect(seasonLabel(JAN, "fr", "UTC")).toBe("janvier 2027");
    expect(seasonLabel(FEB, "en", "UTC")).toBe("February 2027");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("le mois se lit en temps universel, même sur un appareil réglé à l'ouest", () => {
    // Les tests tournent en temps universel (ADR 0060) : on règle l'appareil sur New York.
    vi.stubEnv("TZ", "America/New_York");
    const midnight = Date.UTC(2027, 0, 1);
    expect(new Date(midnight).getMonth()).toBe(11);
    expect(seasonLabel(midnight, "fr")).toBe("janvier 2027");
    expect(seasonLabel(midnight, "en")).toBe("January 2027");
  });
});
