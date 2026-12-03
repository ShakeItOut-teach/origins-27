import { describe, expect, it } from "vitest";
import { BALANCE, RATE_LIMITS, SEASON_CLOSING, SeasonClosingSchema } from "./index";

describe("la clôture de la saison", () => {
  it("garde les parties figées 30 jours après la fin (ADR 0027, question 16)", () => {
    expect(SEASON_CLOSING.keepDays).toBe(30);
  });

  it("un lot reste petit, et une réservation dure plus longtemps qu'un lot", () => {
    expect(SeasonClosingSchema.safeParse(SEASON_CLOSING).success).toBe(true);
    expect(SEASON_CLOSING.batch).toBeLessThanOrEqual(BALANCE.world.organisms);
    expect(SEASON_CLOSING.attempts).toBeGreaterThan(1);
    expect(SeasonClosingSchema.safeParse({ ...SEASON_CLOSING, batch: 1000 }).success).toBe(false);
    expect(SeasonClosingSchema.safeParse({ ...SEASON_CLOSING, extra: 1 }).success).toBe(false);
  });

  it("le podium a trois places pour les joueurs (ADR 0031) et trois pour les bannières", () => {
    expect(SEASON_CLOSING.podiumPlayers).toBe(3);
    expect(SEASON_CLOSING.podiumBanners).toBe(3);
    expect(SeasonClosingSchema.safeParse({ ...SEASON_CLOSING, podiumPlayers: 99 }).success).toBe(
      false,
    );
  });

  it("l'écran de fermeture redemande le podium sans buter sur la limite de débit", () => {
    const { max, windowSeconds } = RATE_LIMITS.podium;
    // Une demande toutes les `podiumPollSeconds` reste sous la limite du chemin, même à deux onglets.
    expect((2 * windowSeconds) / SEASON_CLOSING.podiumPollSeconds).toBeLessThanOrEqual(max);
    expect(SeasonClosingSchema.safeParse({ ...SEASON_CLOSING, podiumPollSeconds: 1 }).success).toBe(
      false,
    );
  });

  it("après une panne, l'attente grandit sans jamais passer sous le pas ordinaire", () => {
    expect(SEASON_CLOSING.podiumRetryMaxSeconds).toBeGreaterThanOrEqual(
      SEASON_CLOSING.podiumPollSeconds,
    );
    expect(SEASON_CLOSING.podiumSpreadSeconds).toBeLessThan(SEASON_CLOSING.podiumPollSeconds);
  });
});
