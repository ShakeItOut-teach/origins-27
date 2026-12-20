import { describe, expect, it } from "vitest";
import { BALANCE, BalanceSchema, SEASON_DAYS } from ".";

/** L'équilibrage avec une autre réserve de départ. */
function withStartReserve(startReserve: unknown): unknown {
  return { ...BALANCE, startReserve };
}

describe("la réserve de départ dans les données (ADR 0141)", () => {
  it("une nuit de sept heures, pendant les dix premiers jours", () => {
    expect(BALANCE.startReserve).toEqual({ lastDay: 10, hours: 7 });
  });

  it("le schéma refuse un jour hors de la saison, une durée nulle ou trop longue, un nombre à virgule", () => {
    const ok = (value: unknown) => BalanceSchema.safeParse(withStartReserve(value)).success;
    expect(ok({ lastDay: 1, hours: 1 })).toBe(true);
    expect(ok({ lastDay: SEASON_DAYS, hours: 24 })).toBe(true);
    expect(ok({ lastDay: 0, hours: 7 })).toBe(false);
    expect(ok({ lastDay: SEASON_DAYS + 1, hours: 7 })).toBe(false);
    expect(ok({ lastDay: 10, hours: 0 })).toBe(false);
    expect(ok({ lastDay: 10, hours: 25 })).toBe(false);
    expect(ok({ lastDay: 10, hours: 7.5 })).toBe(false);
    expect(ok({ lastDay: 10 })).toBe(false);
    expect(ok({ lastDay: 10, hours: 7, percent: 600 })).toBe(false);
  });
});
