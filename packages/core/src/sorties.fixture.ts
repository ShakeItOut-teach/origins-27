import { BALANCE } from "@o27/data";
import type { HeroId, Order } from "@o27/data";
import { DAY_MS, MICRO, advance, applyOrder, createPlayer, partyOf, visiblePrey } from "./index";
import type { PlayerState } from "./index";

export const HOUR = 3_600_000;
export const SEASON = 1_800_000_000_000;
export const NOW = SEASON + 8 * DAY_MS + HOUR;
export const ATTACKER: HeroId = "heros-helicoprion";
export const OTHER: HeroId = "heros-coelacanthe";
export const OWNED = { level: 10, stars: 2, experience: 0 };

export function player(more: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return advance(
    {
      ...base,
      tier: 9,
      firstRaidDone: true,
      mutations: ["fastMetabolism", "harpoon", "flagellum", "armorPlates"],
      counters: { ...base.counters, organellesBuilt: 4, mutationsChosen: 4, mapHarvests: 5 },
      organelles: { ...base.organelles, mitochondrion: 5, vacuole: 9, nursery: 4, symbiosome: 1 },
      resources: { sugar: 900 * MICRO, bricks: 900 * MICRO, proteins: 0 },
      troops: partyOf({ hunter: 60, armored: 60, swift: 60 }),
      energy: BALANCE.energy.max,
      energyAt: NOW,
      firstHour: null,
      shieldUntil: NOW + 20 * DAY_MS,
      nextRaidAt: NOW + 25 * DAY_MS,
      ...more,
    },
    NOW,
  ).state;
}

export function led(offense: HeroId | null, defense: HeroId | null = null): PlayerState {
  const { heroes } = player();
  return player({
    heroes: { ...heroes, owned: { [ATTACKER]: OWNED, [OTHER]: OWNED }, offense, defense },
  });
}

export function ok(state: PlayerState, order: Order, now = state.now): PlayerState {
  const result = applyOrder(state, order, now);
  if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
  return result.state;
}

export const PREYS = visiblePrey(27, 4).map((prey) => prey.id);
