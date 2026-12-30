import { DAY_MS, createPlayer, newHeroes } from "@o27/core";
import type { HeroEssences, Heroes, PlayerState } from "@o27/core";

export const SEASON = 1_800_000_000_000;
export const NOW = SEASON + 8 * DAY_MS;
export const TODAY = 9;
export const HOUR_MS = DAY_MS / 24;

export const ago = (hours: number): number => NOW - hours * HOUR_MS;

export const essences = (patch: Partial<HeroEssences> = {}): HeroEssences => ({
  ...{ followed: null, waiting: 0, day: TODAY, paid: {}, attackers: {}, repelled: [], formed: [] },
  ...patch,
});

export function fighter(
  gained: Partial<HeroEssences> = {},
  { tier = 9, heroes = {} }: { readonly tier?: number; readonly heroes?: Partial<Heroes> } = {},
): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return {
    ...{ ...base, tier },
    heroes: { ...newHeroes(), arrival: 0, chests: 0, ...heroes, essences: essences(gained) },
  };
}
