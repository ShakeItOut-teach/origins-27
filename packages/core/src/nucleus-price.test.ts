/**
 * Le prix et la durée des premiers rangs du Noyau (ADR 0140) : le rang 2 a les siens, les rangs
 * suivants rejoignent l'ordinaire par une progression régulière, et rien ne change à partir du
 * rang où l'ordinaire revient.
 */
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { MICRO, advance, createPlayer, levelCost, levelDuration, modifierPercent } from "./index";
import type { PlayerState } from "./index";

const T0 = 1_800_000_000_000;
const RULE = BALANCE.nucleusRule;

/** Une cellule neuve, sans aucun bonus : les prix tels que les donne la formule. */
function bare(): PlayerState {
  return createPlayer(7, T0, T0);
}

const MEASURED: Readonly<Record<number, readonly [number, number]>> = {
  5: [1_310_720_000, 2_457_600_000],
  6: [2_175_795_200, 4_079_616_000],
  7: [3_611_820_032, 6_772_162_560],
  8: [5_995_621_253, 11_241_789_849],
  9: [9_952_731_279, 18_661_371_149],
  10: [16_521_533_923, 30_977_876_107],
  11: [27_425_746_312, 51_423_274_337],
  12: [45_526_738_877, 85_362_635_399],
  13: [58_274_225_762, 109_264_173_310],
  14: [74_591_008_975, 139_858_141_836],
  15: [95_476_491_488, 179_018_421_550],
  16: [122_209_909_104, 229_143_579_584],
  17: [156_428_683_653, 293_303_781_867],
  18: [200_228_715_075, 375_428_840_789],
  19: [256_292_755_296, 480_548_916_209],
  20: [328_054_726_778, 615_102_612_747],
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

  it("le premier prix du Noyau ne touche pas les rangs 5 à 20 : ce sont les prix mesurés (ADR 0250)", () => {
    expect(RULE.regularFromRank).toBe(5);
    for (let rank = 5; rank <= BALANCE.higherRanks.maxLevel; rank++) {
      const cost = levelCost(bare(), "nucleus", rank);
      expect([cost.sugar, cost.bricks], `Noyau ${String(rank)}`).toEqual(MEASURED[rank]);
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

const MEASURED_MS: Readonly<Record<number, number>> = {
  5: 911_250,
  6: 4_200_000,
  7: 8_400_000,
  8: 12_600_000,
  9: 16_800_000,
  10: 21_000_000,
  11: 25_200_000,
  12: 37_392_100,
  13: 48_235_809,
  14: 62_224_193,
  15: 80_269_208,
  16: 103_547_278,
  17: 133_575_988,
  18: 172_313_024,
  19: 222_283_800,
  20: 286_746_102,
};

describe("la durée des premiers rangs du Noyau (ADR 0140)", () => {
  it("le rang 2 se bâtit en 90 s ; les rangs 3 et 4 rejoignent le rang 5, à la seconde près", () => {
    const seconds = (rank: number) => levelDuration(bare(), "nucleus", rank) / 1000;
    expect(seconds(2)).toBe(RULE.firstRank.seconds);
    expect([seconds(2), seconds(3), seconds(4)]).toEqual([90, 194, 421]);
    // Même rapport d'un rang au suivant, du rang 2 au rang 5 : à 1 % près (arrondi à la seconde).
    const ratios = [2, 3, 4].map((rank) => seconds(rank + 1) / seconds(rank));
    for (const ratio of ratios) expect(Math.abs(ratio / (ratios[0] ?? 1) - 1)).toBeLessThan(0.01);
  });

  it("la première durée du Noyau ne touche pas les rangs 5 à 20 : ce sont les durées mesurées (ADR 0250)", () => {
    for (let rank = 5; rank <= BALANCE.higherRanks.maxLevel; rank++) {
      expect(levelDuration(bare(), "nucleus", rank), `Noyau ${String(rank)}`).toBe(
        MEASURED_MS[rank],
      );
    }
  });

  it("les bonus de durée s'appliquent aussi aux premiers rangs", () => {
    const state = { ...bare(), organelles: { ...bare().organelles, nucleus: 3 } };
    const percent = modifierPercent(state, "buildTime");
    expect(percent).toBeLessThan(0);
    expect(levelDuration(state, "nucleus", 4)).toBe(Math.floor((421_000 * (100 + percent)) / 100));
  });

  it("seul le Noyau a cette durée : les autres organites gardent la leur", () => {
    for (const id of ORGANELLE_IDS.filter((organelle) => organelle !== "nucleus")) {
      const data = BALANCE.organelles[id];
      const rate = BALANCE.upgrade.timeGrowthPercent;
      expect(levelDuration(bare(), id, 2), id).toBe(
        Math.floor((data.buildSeconds * 1000 * rate) / 100),
      );
    }
  });

  it("un chantier du Noyau 2 lancé avant la règle finit à son heure d'avant", () => {
    // Lancé avec l'ancienne durée (270 s) : la partie garde sa fin, la règle ne la raccourcit pas.
    const fresh = bare();
    const state: PlayerState = {
      ...fresh,
      construction: {
        organelle: "nucleus",
        toLevel: 2,
        endsAt: T0 + 270_000,
        durationMs: 270_000,
        helped: false,
      },
    };
    const midway = advance(state, T0 + 200_000).state;
    expect(midway.organelles.nucleus).toBe(1);
    expect(midway.construction?.endsAt).toBe(T0 + 270_000);
    expect(advance(midway, T0 + 270_000).state.organelles.nucleus).toBe(2);
  });
});
