// Le score des alliances au tournoi des APEX (ADR 0111, décisions 4 et 10) : la somme des points
// de leurs APEX humains ; un APEX sans alliance joue pour lui seul.
import { describe, expect, it } from "vitest";
import { partyOf } from "./hunt";
import { entry } from "./tournament.fixture";
import { worldTournament } from "./tournament-world";

const strong = (slot: number, more = {}) =>
  entry(slot, { troops: partyOf({ hunter: 2000 + slot }), ...more });

describe("le score des alliances", () => {
  it("est la somme des points de ses APEX", () => {
    const world = worldTournament({
      entries: [
        strong(1, { banner: "aby" }),
        entry(2, { banner: "aby" }),
        entry(3, { banner: "krk" }),
        entry(4, { banner: null }),
      ],
    });
    for (const row of world.banners) {
      const members = world.standings.filter((one) => one.banner === row.banner);
      expect(row.points).toBe(members.reduce((sum, one) => sum + one.points, 0));
      expect(row.apexes).toBe(members.length);
    }
    expect(world.banners.map((row) => row.banner)).toEqual(["aby", "krk"]);
    expect(world.winner?.banner).toBe("aby");
    expect(world.banners.map((row) => row.rank)).toEqual([1, 2]);
  });

  it("un APEX sans alliance ne fait gagner personne, mais peut être le meilleur APEX", () => {
    const world = worldTournament({
      entries: [strong(1, { banner: null }), entry(2, { banner: "lum" })],
    });
    expect(world.champion?.slot).toBe(1);
    expect(world.winner?.banner).toBe("lum");
    expect(world.banners).toHaveLength(1);
  });

  it("sans APEX dans une alliance, personne ne gagne le monde", () => {
    const world = worldTournament({ entries: [entry(1), entry(2)] });
    expect(world.banners).toEqual([]);
    expect(world.winner).toBeNull();
  });

  it("un organisme simulé ne compte pour aucune alliance", () => {
    const world = worldTournament({
      entries: [strong(1, { banner: "tox", human: false }), entry(2, { banner: "nox" })],
    });
    expect(world.banners.map((row) => row.banner)).toEqual(["nox"]);
    expect(world.champion?.slot).toBe(2);
  });

  it("à égalité : la bannière qui a l'APEX le mieux classé, puis l'ordre des bannières", () => {
    // Deux APEX identiques : 2–1 pour le premier sorti des eaux, puis rien d'autre.
    const first = entry(5, { banner: "nox", landedAt: 10 });
    const second = entry(6, { banner: "aby", landedAt: 20 });
    const third = entry(7, { banner: "mer", landedAt: 30 });
    const world = worldTournament({ entries: [first, second, third] });
    const points = world.banners.map((row) => row.points);
    expect(points).toEqual([...points].sort((a, b) => b - a));
    expect(world.winner?.banner).toBe("nox");
    // Quatre APEX pareils : chaque rencontre va 2–1 au premier sorti des eaux (6, 5, 4 et 3 points).
    const same = (slot: number, banner: "aby" | "mer") => entry(slot, { banner, landedAt: slot });
    const tied = worldTournament({
      entries: [same(1, "mer"), same(2, "aby"), same(3, "aby"), same(4, "mer")],
    });
    expect(tied.banners.map((row) => row.points)).toEqual([9, 9]);
    // « aby » vient avant « mer » dans l'ordre des bannières, mais « mer » a le premier APEX.
    expect(tied.winner?.banner).toBe("mer");
  });
});
