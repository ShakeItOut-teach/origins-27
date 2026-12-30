import { leagueGain, ranking } from "@o27/core";
import { BALANCE, SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { leagueGains, leagueLegend, leagueMiddle, leaguePays } from "./leagueReward";
import { atRank } from "./leagueRank.fixture";

const gainAt = (rank: number) => leagueGain(ranking(atRank(rank), "power"));

describe("ce que la ligue annonce (ADR 0250, ADR 0262)", () => {
  it("le dernier jour n'annonce rien : le dernier minuit ne paie pas", () => {
    expect([1, SEASON_DAYS - 1].map((day) => leaguePays(atRank(1, day)))).toEqual([true, true]);
    expect([SEASON_DAYS, SEASON_DAYS + 1].map((day) => leaguePays(atRank(1, day)))).toEqual([
      false,
      false,
    ]);
  });

  it("trois ressources, même pour le premier, et le « ? » nomme les mêmes (G-60)", () => {
    for (const rank of [1, 6]) {
      const kinds = leagueGains("fr", gainAt(rank)).map(({ kind }) => kind);
      expect(kinds).toEqual(["sugar", "bricks", "proteins"]);
      expect(leagueLegend("fr", gainAt(rank)).map(({ id }) => id)).toEqual(kinds);
    }
  });

  it("les nombres des phrases viennent des réglages, dans les deux langues (B-24)", () => {
    const { productionHours } = BALANCE.leagueReward;
    expect(leagueMiddle("fr")).toContain(`${String(productionHours)} heures de production`);
    expect(leagueMiddle("en")).toContain(`${String(productionHours)} hours of production`);
  });
});
