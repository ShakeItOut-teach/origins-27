import { DAY_MS, MICRO, advance, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { MutationId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { ECONOMY_PLAN, RAIDER_PLAN, genesToChoose, planFor } from "./genes";

const SEASON = 1_800_000_000_000;

function player(tier: number, mutations: readonly MutationId[], sugar = 1_000_000): PlayerState {
  const now = SEASON + 17 * DAY_MS;
  const base = createPlayer(3, SEASON, now, { worldSeed: 27, slot: 4 });
  // Le palier est posé après : le robot lit celui qu'on lui donne.
  const state = advance(
    {
      ...base,
      tier,
      mutations,
      counters: { ...base.counters, harvests: 10, organellesBuilt: 4, mutationsChosen: 1 },
      organelles: { ...base.organelles, vacuole: 20, plasmid: 1 },
      resources: { ...base.resources, sugar: sugar * MICRO },
    },
    now,
  ).state;
  return { ...state, tier };
}

describe("le robot choisit ses gènes dans la grille", () => {
  it("à la première ligne, les premiers gènes libres", () => {
    expect(genesToChoose(player(2, []))).toEqual({
      type: "chooseGenes",
      genes: ["fastMetabolism", "digestivePouch"],
    });
  });

  it("ensuite, il suit son plan : les gènes d'économie, ou ceux du grand pilleur", () => {
    const first: MutationId[] = ["fastMetabolism", "digestivePouch"];
    expect(genesToChoose(player(8, first))).toEqual({
      type: "chooseGenes",
      genes: ["thrift", "quickDivision"],
    });
    expect(genesToChoose(player(8, first), planFor(6))).toEqual({
      type: "chooseGenes",
      genes: ["quickDivision", "harpoon"],
    });
    expect(planFor(2)).toBe(ECONOMY_PLAN);
    expect(planFor(6)).toBe(RAIDER_PLAN);
  });

  it("une paire entamée se complète par le premier gène libre", () => {
    // Une ancienne partie : la Paroi épaisse déjà prise, il ne reste qu'un gène à prendre.
    expect(genesToChoose(player(2, ["thickWall"]))).toEqual({
      type: "chooseGenes",
      genes: ["fastMetabolism"],
    });
  });

  it("rien quand la ligne attend son palier, qu'il manque de quoi payer, ou que tout est pris", () => {
    expect(genesToChoose(player(7, ["thickWall", "swiftCilia"]))).toBeNull();
    expect(genesToChoose(player(8, ["thickWall", "swiftCilia"], 0))).toBeNull();
    const all: MutationId[] = ["thickWall", "swiftCilia", "armorPlates", "harpoon"];
    expect(genesToChoose(player(11, [...all, "dormancy", "flagellum"]))).toBeNull();
  });
});
