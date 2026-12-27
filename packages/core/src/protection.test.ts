import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createPlayer } from "./player";
import { nightEnd } from "./protection";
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

  it("la nuit rompue avant le changement protège à nouveau, cette nuit-là seulement", () => {
    const broken = asleep({ nightOffUntil: START + SEVEN_AND_A_HALF });
    expect(nightEnd(broken, START + 2 * HOUR)).toBe(START + LENGTH);
    expect(nightEnd(broken, START + LENGTH)).toBe(0);
    const brokenAgain = asleep({ nightOffUntil: START + LENGTH });
    expect(nightEnd(brokenAgain, START + 3 * HOUR)).toBe(0);
    expect(nightEnd(brokenAgain, START + DAY)).toBe(START + DAY + LENGTH);
  });
});
