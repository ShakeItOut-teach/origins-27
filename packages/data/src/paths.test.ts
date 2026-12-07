import { describe, expect, it } from "vitest";
import {
  BALANCE,
  PATH_FORKS,
  PATH_IDS,
  PATHS,
  PathsSchema,
  STRONG_AGAINST,
  UNLOCKS,
  UNOPENED_ORDERS,
  en,
  enScience,
  fr,
  frScience,
} from "./index";

describe("les 27 chemins : la fourche du souffle", () => {
  it("les chiffres de la spécification passent le schéma, et BALANCE les reprend", () => {
    expect(PathsSchema.safeParse(PATHS).success).toBe(true);
    expect(BALANCE.paths).toEqual(PATHS);
  });

  it("chaque fourche a un cercle de ses trois branches, chaque branche une troupe à elle", () => {
    for (const fork of PATH_FORKS) {
      const mine = PATH_IDS.filter((id) => {
        const home: string = BALANCE.paths.branches[id].fork;
        return home === fork;
      });
      expect([...BALANCE.paths.forks[fork].cycle].sort()).toEqual([...mine].sort());
    }
    const troops = PATH_IDS.map((id) => BALANCE.paths.branches[id].troop);
    expect(new Set(troops).size).toBe(PATH_IDS.length);
  });

  it("refuse un cercle incomplet ou une troupe partagée", () => {
    const cycle = ["photosynthesis", "photosynthesis", "chemosynthesis"] as const;
    const broken = { ...PATHS, forks: { breath: { tier: 7, cycle } } };
    expect(PathsSchema.safeParse(broken).success).toBe(false);
    const shared = {
      ...PATHS,
      branches: {
        ...PATHS.branches,
        fermentation: { ...PATHS.branches.fermentation, troop: "diatom" },
      },
    };
    expect(PathsSchema.safeParse(shared).success).toBe(false);
    const soft = { ...PATHS, counter: { strongPercent: 200, weakPercent: 100 } };
    expect(PathsSchema.safeParse(soft).success).toBe(false);
  });

  it("une troupe de branche est du palier de sa fourche, sans gène ni famille", () => {
    for (const id of PATH_IDS) {
      const branch = BALANCE.paths.branches[id];
      const troop = BALANCE.troops[branch.troop];
      expect(troop.tier).toBe(BALANCE.paths.forks[branch.fork].tier);
      expect(troop.family).toBeNull();
      expect(troop.genes).toBe(0);
      // Elle compte double contre une sorte de proie, comme les troupes de son rang.
      expect(STRONG_AGAINST[branch.troop]).not.toBeNull();
    }
  });

  it("aucune fourche ne s'ouvre avant son ordre : choosePath n'est dans aucun palier (B-23)", () => {
    expect(UNOPENED_ORDERS).toContain("choosePath");
    expect(UNLOCKS.some((unlock) => unlock.orders.includes("choosePath"))).toBe(false);
  });

  it("chaque branche et chaque troupe ont leurs textes, simples et savants, en deux langues", () => {
    for (const id of PATH_IDS) {
      const troop = BALANCE.paths.branches[id].troop;
      for (const texts of [fr, en] as readonly Readonly<Record<string, string>>[]) {
        expect(texts[`path.${id}.name`]).not.toBe("");
        expect(texts[`path.${id}.effect`]).toContain("{percent}");
        expect(texts[`path.${id}.beats`]).not.toBe("");
        expect(texts[`troop.${troop}.name`]).not.toBe("");
        expect(texts[`troop.${troop}.role`]).not.toBe("");
      }
      for (const texts of [frScience, enScience]) {
        expect(texts[`path.${id}.name`]).not.toBe("");
        expect(texts[`troop.${troop}.name`]).not.toBe("");
      }
    }
    expect(fr["fork.breath.name"]).toBe("Respirer");
  });
});
