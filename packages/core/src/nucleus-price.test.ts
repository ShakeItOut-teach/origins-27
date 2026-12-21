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

/**
 * Les prix du Noyau des rangs 5 à 20, relevés avant la règle (19/12/2026), en millionièmes :
 * ATP puis lipides. La règle ne doit en changer aucun. Relevés de nouveau quand les rangs 6 à 12
 * sont revenus à +65 % par rang (ADR 0141) : le rang 5 n'a pas bougé.
 */
const BEFORE: Readonly<Record<number, readonly [number, number]>> = {
  5: [1_310_720_000, 2_457_600_000],
  6: [2_162_688_000, 4_055_040_000],
  7: [3_568_435_200, 6_690_816_000],
  8: [5_887_918_080, 11_039_846_400],
  9: [9_715_064_832, 18_215_746_560],
  10: [16_029_856_972, 30_055_981_824],
  11: [26_449_264_003, 49_592_370_009],
  12: [43_641_285_604, 81_827_410_514],
  13: [55_424_432_717, 103_920_811_352],
  14: [70_389_029_550, 131_979_430_417],
  15: [89_394_067_528, 167_613_876_629],
  16: [113_530_465_760, 212_869_623_318],
  17: [144_183_691_515, 270_344_421_613],
  18: [183_113_288_224, 343_337_415_448],
  19: [232_553_876_044, 436_038_517_618],
  20: [295_343_422_575, 553_768_917_374],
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

/**
 * Les durées du chantier du Noyau des rangs 5 à 20, relevées avant la règle (19/12/2026), en
 * millisecondes. La règle ne doit en changer aucune. Rangs 13 à 20 relevés de nouveau quand
 * leur durée est passée de +26 % à +24 % par rang, puis revenue à +26 % depuis le tirage séparé du
 * rang des coffres (T1-2, ADR 0145) : les rangs 5 à 12 n'ont pas bougé.
 */
const BEFORE_MS: Readonly<Record<number, number>> = {
  5: 911_250,
  6: 4_200_000,
  7: 8_400_000,
  8: 12_600_000,
  9: 16_800_000,
  10: 21_000_000,
  11: 25_200_000,
  12: 37_392_100,
  13: 47_114_046,
  14: 59_363_697,
  15: 74_798_258,
  16: 94_245_805,
  17: 118_749_714,
  18: 149_624_639,
  19: 188_527_045,
  20: 237_544_076,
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

  it("rien ne change à partir du rang 5 : les durées des rangs 5 à 20 sont celles d'avant", () => {
    for (let rank = 5; rank <= BALANCE.higherRanks.maxLevel; rank++) {
      expect(levelDuration(bare(), "nucleus", rank), `Noyau ${String(rank)}`).toBe(BEFORE_MS[rank]);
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
      construction: { organelle: "nucleus", toLevel: 2, endsAt: T0 + 270_000, helped: false },
    };
    const midway = advance(state, T0 + 200_000).state;
    expect(midway.organelles.nucleus).toBe(1);
    expect(midway.construction?.endsAt).toBe(T0 + 270_000);
    expect(advance(midway, T0 + 270_000).state.organelles.nucleus).toBe(2);
  });
});
