import { leagueGain, ranking } from "@o27/core";
import { BALANCE, RANKING_IDS, SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { leagueGains, leagueLegend, leagueMiddle, leaguePays, shownChests } from "./leagueReward";
import { atRank } from "./leagueRank.fixture";

const TOP = BALANCE.leagueReward.topChests;
const gainAt = (rank: number) => leagueGain(ranking(atRank(rank), "power"));
const ids = (rank: number, category: "power" | "cell") =>
  leagueLegend("fr", gainAt(rank), category).map(({ id }) => id);

describe("ce que la ligue annonce (ADR 0250)", () => {
  it("les coffres se lisent sur les premières lignes de la page Puissance, et nulle part ailleurs", () => {
    const state = atRank(6);
    const ranks = Array.from({ length: TOP.length + 2 }, (_, index) => index + 1);
    expect(ranks.map((rank) => shownChests(state, "power", rank))).toEqual([...TOP, 0, 0]);
    for (const category of RANKING_IDS.filter((id) => id !== "power"))
      expect(shownChests(state, category, 1), category).toBe(0);
  });

  it("le dernier jour n'annonce rien : le dernier minuit ne paie pas", () => {
    expect([1, SEASON_DAYS - 1].map((day) => leaguePays(atRank(1, day)))).toEqual([true, true]);
    expect([SEASON_DAYS, SEASON_DAYS + 1].map((day) => leaguePays(atRank(1, day)))).toEqual([
      false,
      false,
    ]);
    expect(shownChests(atRank(1, SEASON_DAYS), "power", 1)).toBe(0);
  });

  it("les coffres de héros ne sont dans le gain que pour les premiers", () => {
    const kinds = (rank: number) => leagueGains("fr", gainAt(rank)).map(({ kind }) => kind);
    expect(kinds(TOP.length)).toEqual(["sugar", "bricks", "proteins", "heroChests"]);
    expect(kinds(TOP.length + 1)).toEqual(["sugar", "bricks", "proteins"]);
  });

  it("le « ? » nomme le coffre dès qu'une ligne ou le gain en montre un, une seule fois (G-60)", () => {
    const resources = ["sugar", "bricks", "proteins"];
    expect(ids(1, "power")).toEqual([...resources, "chest"]);
    expect(ids(6, "power")).toEqual([...resources, "chest"]);
    expect(ids(1, "cell")).toEqual([...resources, "chest"]);
    expect(ids(6, "cell")).toEqual(resources);
  });

  it("les nombres des phrases viennent des réglages, dans les deux langues (B-24)", () => {
    const { productionHours } = BALANCE.leagueReward;
    expect(leagueMiddle("fr")).toContain(`${String(productionHours)} heures de production`);
    expect(leagueMiddle("en")).toContain(`${String(productionHours)} hours of production`);
    const chest = (lang: "fr" | "en") =>
      leagueLegend(lang, gainAt(1), "power").find(({ id }) => id === "chest")?.text;
    expect(chest("fr")).toBe(
      `Coffres de héros, pour les ${String(TOP.length)} premiers de l’océan`,
    );
    expect(chest("en")).toBe(`Hero chests, for the ocean’s top ${String(TOP.length)}`);
  });
});
