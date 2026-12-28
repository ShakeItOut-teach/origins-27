import { heroCellsNeeded } from "@o27/core";
import type { GameEvent, PlayerState } from "@o27/core";
import { HERO_IDS } from "@o27/data";
import type { HeroId } from "@o27/data";
import type { Reveal } from "./heroReveal";
import { isRecord } from "./read";
import { readJson, writeJson } from "./shelf";
import type { Shelf } from "./shelf";

export const KNOWN_HEROES_KEY = "o27.heros-connus.v1";

export interface KnownHeroes {
  readonly heroes: readonly HeroId[];
  readonly at: number;
}

const gameOf = (state: PlayerState): string => `${String(state.seed)}/${String(state.seasonStart)}`;

export const ownedIn = (state: PlayerState): readonly HeroId[] =>
  HERO_IDS.filter((hero) => state.heroes.owned[hero] !== undefined);

export function readKnownHeroes(shelf: Shelf | null, state: PlayerState): KnownHeroes | null {
  const kept = readJson(shelf, KNOWN_HEROES_KEY);
  if (!isRecord(kept) || kept.game !== gameOf(state) || !Array.isArray(kept.heroes)) return null;
  const found: readonly unknown[] = kept.heroes;
  return {
    heroes: HERO_IDS.filter((hero) => found.includes(hero)),
    at: typeof kept.at === "number" ? kept.at : 0,
  };
}

export function saveKnownHeroes(
  shelf: Shelf | null,
  state: PlayerState,
  heroes: readonly HeroId[],
): void {
  writeJson(shelf, KNOWN_HEROES_KEY, { game: gameOf(state), heroes, at: state.now });
}

export function formedAway(state: PlayerState, known: KnownHeroes): readonly HeroId[] {
  const paid = new Set(
    state.reports.filter(({ at }) => at >= known.at).map(({ essences }) => essences?.hero),
  );
  return ownedIn(state).filter((hero) => !known.heroes.includes(hero) && paid.has(hero));
}

export interface GainedHeroes {
  readonly byFights: readonly HeroId[];
  readonly byChests: readonly HeroId[];
}

export function gainedIn(events: readonly GameEvent[]): GainedHeroes {
  const gained = events.filter((event) => event.type === "heroGained");
  return {
    byFights: gained.filter((event) => event.byFights === true).map(({ hero }) => hero),
    byChests: gained.filter((event) => event.byFights !== true).map(({ hero }) => hero),
  };
}

export function formedReveal(hero: HeroId): Reveal {
  const need = heroCellsNeeded(hero);
  return {
    ...{ hero, kind: "formed", cells: need, gathered: 0, need, known: false, full: false },
    ...{ gauged: false, amber: 0, guaranteed: false, arrival: false, rank: "standard", boosts: 0 },
  };
}
