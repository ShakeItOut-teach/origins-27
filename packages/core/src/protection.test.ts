import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createPlayer } from "./player";
import { dropShield, nightEnd, setNight } from "./protection";
import type { PlayerState } from "./types";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const SEVEN_AND_A_HALF = 7.5 * HOUR;
const START = Date.UTC(2026, 11, 27, 22, 0);
const LENGTH = BALANCE.rivals.night.hours * HOUR;

const asleep = (more: Partial<PlayerState> = {}): PlayerState => ({
  ...createPlayer(7, START - 5 * DAY, START),
  nightStart: 22 * 60,
  ...more,
});

describe("une nuit commencée avant que sa durée ne s'allonge (ADR 0240)", () => {
  it("la nuit en cours prend la nouvelle durée, sans rien réécrire dans la partie", () => {
    expect(LENGTH).toBeGreaterThan(SEVEN_AND_A_HALF);
    expect(nightEnd(asleep(), START + SEVEN_AND_A_HALF)).toBe(START + LENGTH);
  });

  it("la nuit rompue avant le changement reste rompue jusqu'à son ancienne fin", () => {
    const lost = START + SEVEN_AND_A_HALF;
    const broken = asleep({ nightOffUntil: lost });
    expect(nightEnd(broken, START + 2 * HOUR)).toBe(0);
    expect(nightEnd(broken, lost - 1)).toBe(0);
    expect(nightEnd(broken, lost)).toBe(START + LENGTH);
    expect(nightEnd(broken, START + DAY)).toBe(START + DAY + LENGTH);
  });
});

describe("attaquer pendant sa nuit, puis en changer l'heure", () => {
  const attackAt = START + HOUR + 5 * 60_000;
  const lostUntil = START + LENGTH;
  const attacked = dropShield(asleep(), attackAt);

  it("une heure plus tardive ne rend pas la nuit perdue", () => {
    expect(attacked.nightOffUntil).toBe(lostUntil);
    const later = setNight(attacked, 23 * 60, attackAt);
    expect(nightEnd(later, attackAt)).toBe(0);
    expect(nightEnd(later, lostUntil - 1)).toBe(0);
    expect(nightEnd(later, lostUntil)).toBe(START + HOUR + LENGTH);
    expect(nightEnd(later, START + HOUR + DAY)).toBe(START + HOUR + DAY + LENGTH);
  });

  it("une nuit neuve qui commence avant la fin de la nuit perdue protège dès cette fin", () => {
    const morning = START + 8 * HOUR;
    const moved = setNight(attacked, 6 * 60, attackAt);
    expect(nightEnd(moved, morning)).toBe(0);
    expect(nightEnd(moved, lostUntil)).toBe(morning + LENGTH);
  });
});
