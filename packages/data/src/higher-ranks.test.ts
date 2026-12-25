import { describe, expect, it } from "vitest";
import { BALANCE, BalanceSchema } from ".";

/** L'équilibrage, avec d'autres rangs supérieurs. */
function withHigherRanks(higherRanks: unknown): unknown {
  return { ...BALANCE, higherRanks };
}

describe("les rangs supérieurs en deux temps (lot 3, ADR 0104 et 0106)", () => {
  it("le second temps est facultatif : sans lui, une seule pente jusqu'au plus haut rang", () => {
    const { maxLevel, costGrowthPercent, timeGrowthPercent, minMinutesPerLevel } =
      BALANCE.higherRanks;
    const single = { maxLevel, costGrowthPercent, timeGrowthPercent, minMinutesPerLevel };
    expect(BalanceSchema.safeParse(withHigherRanks(single)).success).toBe(true);
  });

  it("il commence au-delà du niveau d'origine des organites, et au plus tard au plus haut rang", () => {
    const late = BALANCE.higherRanks.late;
    if (late === undefined) throw new Error("le second temps manque");
    const at = (fromLevel: number) =>
      BalanceSchema.safeParse(
        withHigherRanks({ ...BALANCE.higherRanks, late: { ...late, fromLevel } }),
      ).success;
    expect(at(5)).toBe(false);
    expect(at(6)).toBe(true);
    expect(at(BALANCE.higherRanks.maxLevel)).toBe(true);
    expect(at(BALANCE.higherRanks.maxLevel + 1)).toBe(false);
  });

  it("ses rythmes ne font jamais baisser un prix ni une durée", () => {
    const late = BALANCE.higherRanks.late;
    if (late === undefined) throw new Error("le second temps manque");
    const slower = { ...BALANCE.higherRanks, late: { ...late, costGrowthPercent: 99 } };
    expect(BalanceSchema.safeParse(withHigherRanks(slower)).success).toBe(false);
  });
});

describe("l'APEX demande tous les organites à un niveau atteignable (ADR 0104, BP-04)", () => {
  const at = (allBuildingsLevel: number) =>
    BalanceSchema.safeParse({ ...BALANCE, apex: { ...BALANCE.apex, allBuildingsLevel } }).success;

  it("au plus haut rang : le 20 sur 20 du propriétaire", () => {
    expect(BALANCE.apex.allBuildingsLevel).toBe(BALANCE.higherRanks.maxLevel);
    expect(at(BALANCE.higherRanks.maxLevel)).toBe(true);
  });

  it("jamais au-delà du plus haut rang : personne n'y arriverait", () => {
    expect(at(BALANCE.higherRanks.maxLevel + 1)).toBe(false);
  });
});

describe("le rang de la terre ferme (ADR 0115, décision 6)", () => {
  const at = (landRanks: unknown) =>
    BalanceSchema.safeParse({ ...BALANCE, apex: { ...BALANCE.apex, landRanks } }).success;

  it("« améliorés oui de +1 » : un rang de plus, où « le stockage double »", () => {
    expect(BALANCE.apex.landRanks).toEqual({ levels: 1, storageGrowthPercent: 200 });
  });

  it("au moins un rang, et une réserve qui ne rapetisse jamais", () => {
    expect(at({ levels: 0, storageGrowthPercent: 200 })).toBe(false);
    expect(at({ levels: 1, storageGrowthPercent: 99 })).toBe(false);
    expect(at({ levels: 1, storageGrowthPercent: 100 })).toBe(true);
  });

  it("l'aide des Jonctions reste sous le chantier entier, rang de la terre compris", () => {
    const junctions = BALANCE.organelles.junctions.effect;
    if (junctions.kind !== "embassy") throw new Error("les Jonctions portent l'ambassade");
    const { help, tech, techs } = BALANCE.alliance;
    const room = 100 - help.buildPercent - techs.helping.perLevel * tech.maxLevel;
    // Au plus haut rang de la mer, l'aide passe encore ; avec assez de rangs de terre, plus.
    const levels =
      Math.ceil(room / junctions.helpPercentPerLevel) - BALANCE.higherRanks.maxLevel + 1;
    expect(at({ levels, storageGrowthPercent: 200 })).toBe(false);
    expect(at({ levels: levels - 1, storageGrowthPercent: 200 })).toBe(true);
  });
});
