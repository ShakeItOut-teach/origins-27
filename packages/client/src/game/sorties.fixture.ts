import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  isAlly,
  nearRivals,
  partyOf,
  visiblePlaces,
  visiblePrey,
} from "@o27/core";
import type { PlayerState, Raid } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { HeroId, Order } from "@o27/data";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 8 * DAY_MS;

export const LEADER: HeroId = "heros-limule";
export const PARTY = partyOf({ hunter: 15, armored: 15, swift: 15 });

export function troopPlayer(more: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const owned = { [LEADER]: { level: 1, stars: 0, experience: 0 } };
  return advance(
    {
      ...base,
      tier: 9,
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
      heroes: { ...base.heroes, owned, offense: LEADER, defense: null },
      ...more,
    },
    NOW,
  ).state;
}

export function sent(state: PlayerState, ...orders: readonly Order[]): PlayerState {
  return orders.reduce((current, order) => {
    const result = applyOrder(current, order, current.now);
    if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
    return result.state;
  }, state);
}

export function at(ids: readonly string[], index: number): string {
  const id = ids[index];
  if (id === undefined) throw new Error("cible attendue");
  return id;
}

export const PLACES = visiblePlaces(27, 4).map((place) => place.id);
export const PREYS = visiblePrey(27, 4).map((prey) => prey.id);
export const RIVALS = nearRivals(troopPlayer())
  .filter((rival) => !isAlly(troopPlayer(), rival))
  .map((rival) => rival.id);

export function duel(more: Partial<Raid> = {}): PlayerState {
  const state = sent(troopPlayer(), raid(0));
  return {
    ...state,
    sorties: state.sorties.map((out) =>
      out.type === "raid" ? { ...out, versus: 5, ...more } : out,
    ),
  };
}

export const trip = (index: number): Order => ({
  type: "sendExpedition",
  place: at(PLACES, index),
});
export const hunt = (index: number): Order => ({
  type: "sendHunt",
  prey: at(PREYS, index),
  party: PARTY,
});
export const raid = (index: number): Order => ({
  type: "sendRaid",
  rival: at(RIVALS, index),
  party: PARTY,
});
