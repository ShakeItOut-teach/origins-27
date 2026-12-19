/**
 * Le prix des premiers rangs du Noyau (ADR 0140) : le rang 2 a son propre prix, les rangs
 * suivants rejoignent le prix ordinaire par une progression régulière, et rien ne change à
 * partir du rang où le prix ordinaire revient.
 */
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { MICRO, createPlayer, levelCost, modifierPercent } from "./index";
import type { PlayerState } from "./index";

const T0 = 1_800_000_000_000;
const RULE = BALANCE.nucleusRule;

/** Une cellule neuve, sans aucun bonus : les prix tels que les donne la formule. */
function bare(): PlayerState {
  return createPlayer(7, T0, T0);
}

/**
 * Les prix du Noyau des rangs 5 à 20, relevés avant la règle (19/12/2026), en millionièmes :
 * ATP puis lipides. La règle ne doit en changer aucun.
 */
const BEFORE: Readonly<Record<number, readonly [number, number]>> = {
  5: [1_310_720_000, 2_457_600_000],
  6: [2_228_224_000, 4_177_920_000],
  7: [3_787_980_800, 7_102_464_000],
  8: [6_439_567_360, 12_074_188_800],
  9: [10_947_264_512, 20_526_120_960],
  10: [18_610_349_670, 34_894_405_632],
  11: [31_637_594_439, 59_320_489_574],
  12: [53_783_910_546, 100_844_832_275],
  13: [68_305_566_393, 128_072_936_989],
  14: [86_748_069_319, 162_652_629_976],
  15: [110_170_048_035, 206_568_840_069],
  16: [139_915_961_004, 262_342_426_887],
  17: [177_693_270_475, 333_174_882_146],
  18: [225_670_453_503, 423_132_100_325],
  19: [286_601_475_948, 537_377_767_412],
  20: [363_983_874_453, 682_469_764_613],
};

const units = (micro: number): number => micro / MICRO;

describe("le prix des premiers rangs du Noyau (ADR 0140)", () => {
  it("le rang 2 coûte son propre prix : 120 ATP et 40 lipides", () => {
    const cost = levelCost(bare(), "nucleus", 2);
    expect(cost).toEqual({
      sugar: RULE.firstRank.sugar * MICRO,
      bricks: RULE.firstRank.bricks * MICRO,
      proteins: 0,
    });
    expect([units(cost.sugar), units(cost.bricks)]).toEqual([120, 40]);
  });

  it("les rangs 3 et 4 rejoignent le prix du rang 5 en progression régulière, à l'unité près", () => {
    const at = (rank: number) => levelCost(bare(), "nucleus", rank);
    expect([units(at(3).sugar), units(at(3).bricks)]).toEqual([266, 157]);
    expect([units(at(4).sugar), units(at(4).bricks)]).toEqual([590, 622]);
    // Même rapport d'un rang au suivant, du rang 2 au rang 5 : à 1,5 % près (arrondi à l'unité).
    for (const resource of ["sugar", "bricks"] as const) {
      const ratios = [2, 3, 4].map((rank) => at(rank + 1)[resource] / at(rank)[resource]);
      for (const ratio of ratios)
        expect(Math.abs(ratio / (ratios[0] ?? 1) - 1)).toBeLessThan(0.015);
    }
  });

  it("rien ne change à partir du rang 5 : les prix des rangs 5 à 20 sont ceux d'avant", () => {
    expect(RULE.regularFromRank).toBe(5);
    for (let rank = 5; rank <= BALANCE.higherRanks.maxLevel; rank++) {
      const cost = levelCost(bare(), "nucleus", rank);
      expect([cost.sugar, cost.bricks], `Noyau ${String(rank)}`).toEqual(BEFORE[rank]);
    }
  });

  it("du rang 2 au rang 20, chaque rang coûte plus que le précédent", () => {
    for (let rank = 3; rank <= BALANCE.higherRanks.maxLevel; rank++) {
      const before = levelCost(bare(), "nucleus", rank - 1);
      const after = levelCost(bare(), "nucleus", rank);
      expect(after.sugar, `Noyau ${String(rank)}`).toBeGreaterThan(before.sugar);
      expect(after.bricks, `Noyau ${String(rank)}`).toBeGreaterThan(before.bricks);
    }
  });

  it("les bonus de prix s'appliquent aussi aux premiers rangs", () => {
    const state = { ...bare(), organelles: { ...bare().organelles, nucleus: 3 } };
    const percent = modifierPercent(state, "buildCost");
    expect(percent).toBeLessThan(0);
    const cost = levelCost(state, "nucleus", 4);
    expect(cost.sugar).toBe(Math.floor((590 * MICRO * (100 + percent)) / 100));
    expect(cost.bricks).toBe(Math.floor((622 * MICRO * (100 + percent)) / 100));
  });

  it("seul le Noyau a ce prix : les autres organites gardent le leur", () => {
    for (const id of ORGANELLE_IDS.filter((organelle) => organelle !== "nucleus")) {
      const data = BALANCE.organelles[id];
      const rate = BALANCE.upgrade.costGrowthPercent;
      const cost = levelCost(bare(), id, 2);
      expect(cost.sugar, id).toBe(Math.floor((data.buildCost.sugar * MICRO * rate) / 100));
      expect(cost.bricks, id).toBe(data.upgradeBricks * MICRO);
    }
  });
});
