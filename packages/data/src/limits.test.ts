import { describe, expect, it } from "vitest";
import { PASSAGE_PACE, RATE_LIMITS, RateLimitSchema, SERVER_ROUTES } from "./index";

describe("limites de débit du serveur", () => {
  it("chaque chemin du serveur a exactement une limite", () => {
    expect(Object.keys(RATE_LIMITS).sort()).toEqual([...SERVER_ROUTES].sort());
    expect(new Set(SERVER_ROUTES).size).toBe(SERVER_ROUTES.length);
  });

  it("une limite est un nombre entier de demandes dans une fenêtre bornée", () => {
    for (const limit of Object.values(RATE_LIMITS)) {
      expect(RateLimitSchema.safeParse(limit).success).toBe(true);
    }
    expect(RateLimitSchema.safeParse({ max: 0, windowSeconds: 60 }).success).toBe(false);
    expect(RateLimitSchema.safeParse({ max: 5, windowSeconds: 0.5 }).success).toBe(false);
    expect(RateLimitSchema.safeParse({ max: 5, windowSeconds: 60, extra: 1 }).success).toBe(false);
  });

  it("l'écran du passage redemande sans buter sur la limite, même à deux fenêtres", () => {
    const { max, windowSeconds } = RATE_LIMITS.passage;
    expect((2 * windowSeconds) / PASSAGE_PACE.stepSeconds).toBeLessThanOrEqual(max);
    expect(PASSAGE_PACE.maxSeconds).toBeGreaterThan(PASSAGE_PACE.stepSeconds);
  });
});
