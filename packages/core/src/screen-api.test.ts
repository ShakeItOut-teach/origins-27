import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { attackEndsShield, createPlayer, marginSpan } from "./index";
import { dropShield } from "./protection";
import type { PlayerState } from "./types";

const DAY = 86_400_000;
const HOUR = 3_600_000;
const NOW = 20_000 * DAY + 12 * HOUR;

describe("les règles que l'écran lit (F-01)", () => {
  it("la fourchette d'un espionnage : son bas arrondi en dessous, son haut au-dessus", () => {
    expect(marginSpan(101, 15)).toEqual({ low: 85, high: 117 });
    expect(marginSpan(90, 50)).toEqual({ low: 45, high: 135 });
    expect(marginSpan(37, 0)).toEqual({ low: 37, high: 37 });
  });

  it("attaquer fait tomber une protection exactement quand le moteur en retire une", () => {
    const open: PlayerState = { ...createPlayer(7, NOW - 9 * DAY, NOW), tier: 8, nextRaidAt: NOW };
    const cases: readonly (readonly [PlayerState, boolean])[] = [
      [open, false],
      [{ ...open, shieldUntil: NOW }, false],
      [{ ...open, shieldUntil: NOW + 1 }, true],
      [{ ...open, nightStart: 12 * 60 - 1 }, true],
      [{ ...open, nightStart: 12 * 60 - 1, nightOffUntil: NOW + DAY }, false],
      [{ ...open, tier: BALANCE.organelles.wall.tier, nextRaidAt: null }, true],
    ];
    for (const [state, falls] of cases) {
      expect(attackEndsShield(state, NOW)).toBe(falls);
      expect(dropShield(state, NOW) !== state).toBe(falls);
    }
  });
});
