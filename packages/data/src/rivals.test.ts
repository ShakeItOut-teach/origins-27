import { describe, expect, it } from "vitest";
import { RIVALS, RivalsSchema } from "./rivals";

// ADR 0080, décision 4 : la nuit et les pertes de la défense baissent « très faiblement ».
describe("les protections au plus fin (ADR 0080, décision 4)", () => {
  it("la nuit se règle au quart d'heure, pas plus fin", () => {
    const night = (hours: number) =>
      RivalsSchema.safeParse({ ...RIVALS, night: { ...RIVALS.night, hours } }).success;
    expect(night(7.75)).toBe(true);
    expect(night(8)).toBe(true);
    expect(night(7.8)).toBe(false);
    expect(night(0.75)).toBe(false);
  });

  it("les pertes de la défense se règlent au demi-point, pas plus fin", () => {
    const loss = (defenderLossPercent: number) =>
      RivalsSchema.safeParse({ ...RIVALS, combat: { ...RIVALS.combat, defenderLossPercent } })
        .success;
    expect(loss(15.5)).toBe(true);
    expect(loss(16)).toBe(true);
    expect(loss(15.25)).toBe(false);
    expect(loss(0.5)).toBe(false);
  });
});
