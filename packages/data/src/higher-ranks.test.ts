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
