import { describe, expect, it } from "vitest";
import { VISITORS, VisitorsSchema } from "./index";

describe("les comptes de visiteurs qui n'ont jamais joué", () => {
  it("restent trente jours, la durée acceptée par le propriétaire", () => {
    expect(VISITORS.keepDays).toBe(30);
  });

  it("ne peuvent pas partir plus tôt, ni tous d'un coup", () => {
    expect(VisitorsSchema.safeParse({ ...VISITORS, keepDays: 29 }).success).toBe(false);
    expect(VisitorsSchema.safeParse({ ...VISITORS, purgeBatch: 10_001 }).success).toBe(false);
  });
});
