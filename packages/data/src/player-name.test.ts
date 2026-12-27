import { describe, expect, it } from "vitest";
import {
  GESTURES,
  NameRequestSchema,
  PLAYER_NAME,
  PLAYER_NAME_GESTURES,
  PLAYER_NAME_REQUEST_MAX,
  PlayerNameRulesSchema,
  RATE_LIMITS,
} from "./index";

describe("le nom choisi : réglages et demande", () => {
  it("de 3 à 16 caractères, un changement par semaine, l'ancien nom gardé quatorze jours", () => {
    expect(PLAYER_NAME).toMatchObject({
      minLength: 3,
      maxLength: 16,
      minLetters: 2,
      changeDays: 7,
      keepDays: 14,
      formerShown: 2,
      formerDays: 30,
      visitorDays: 60,
    });
    expect(PlayerNameRulesSchema.safeParse({ ...PLAYER_NAME, changeDays: 0 }).success).toBe(false);
    expect(PlayerNameRulesSchema.safeParse({ ...PLAYER_NAME, autre: 1 }).success).toBe(false);
  });

  it("l'ancien nom reste à son porteur au-delà du prochain changement : il peut le reprendre", () => {
    const { changeDays, keepDays, formerShown } = PLAYER_NAME;
    expect(keepDays).toBeGreaterThan(changeDays);
    expect(keepDays).toBeLessThanOrEqual(changeDays * formerShown);
  });

  it("l'ancien nom est oublié après sa réserve, jamais avant", () => {
    expect(PLAYER_NAME.formerDays).toBeGreaterThanOrEqual(PLAYER_NAME.keepDays);
  });

  it("une demande lit le nom ou en choisit un, et rien d'autre", () => {
    for (const request of [{}, { choisir: "Mirtal" }, { choisir: "" }]) {
      expect(NameRequestSchema.parse(request)).toEqual(request);
    }
    const long = "a".repeat(PLAYER_NAME_REQUEST_MAX + 1);
    for (const request of [
      null,
      [],
      { choisir: 3 },
      { choisir: null },
      { choisir: long },
      { nom: "Mirtal" },
      { choisir: "Mirtal", joueur: "x" },
    ]) {
      expect(NameRequestSchema.safeParse(request).success, JSON.stringify(request)).toBe(false);
    }
  });

  it("le chemin a sa limite, et chaque mesure un nom que l'appareil ne peut pas envoyer", () => {
    expect(RATE_LIMITS.nom).toEqual({ max: 20, windowSeconds: 60 });
    const names = Object.values(PLAYER_NAME_GESTURES);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) {
      expect(name).toMatch(/^[a-zA-Z]{1,24}$/);
      expect(GESTURES).not.toContain(name);
    }
  });
});
