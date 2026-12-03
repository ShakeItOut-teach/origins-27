import { describe, expect, it } from "vitest";
import { CHEAT, CheatSchema } from "./index";

describe("la lutte contre la triche", () => {
  it("la marque de l'IP est gardée 30 jours, comme l'a décidé le propriétaire (ADR 0054)", () => {
    expect(CHEAT.markDays).toBe(30);
  });

  it("refuse une durée nulle, plus longue que 30 jours, ou un champ inconnu", () => {
    expect(CheatSchema.safeParse({ markDays: 0 }).success).toBe(false);
    expect(CheatSchema.safeParse({ markDays: 31 }).success).toBe(false);
    expect(CheatSchema.safeParse({ markDays: 1.5 }).success).toBe(false);
    expect(CheatSchema.safeParse({ markDays: 30, extra: 1 }).success).toBe(false);
  });
});
