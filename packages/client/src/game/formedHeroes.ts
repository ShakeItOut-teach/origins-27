import { heroCellsNeeded } from "@o27/core";
import type { GameEvent, PlayerState } from "@o27/core";
import { HERO_IDS } from "@o27/data";
import type { HeroId } from "@o27/data";
import type { Reveal } from "./heroReveal";
import { isRecord } from "./read";
import { readJson, writeJson } from "./shelf";
import type { Shelf } from "./shelf";

export const SEEN_PARTIES_KEY = "o27.fetes-vues.v1";

export interface SeenParties {
  readonly game: string;
  readonly heroes: readonly HeroId[];
}

export const gameOf = (state: PlayerState): string =>
  `${String(state.seed)}/${String(state.seasonStart)}`;

export function readParties(shelf: Shelf | null, game: string): readonly HeroId[] | null {
  const kept = readJson(shelf, SEEN_PARTIES_KEY);
  if (!isRecord(kept) || kept.game !== game || !Array.isArray(kept.heroes)) return null;
  const found: readonly unknown[] = kept.heroes;
  return HERO_IDS.filter((hero) => found.includes(hero));
}

export function saveParties(shelf: Shelf | null, seen: SeenParties): void {
  writeJson(shelf, SEEN_PARTIES_KEY, seen);
}

export const formedIn = (events: readonly GameEvent[]): readonly HeroId[] =>
  events.flatMap((event) =>
    event.type === "heroGained" && event.byFights === true ? [event.hero] : [],
  );

export function formedReveal(hero: HeroId): Reveal {
  const need = heroCellsNeeded(hero);
  return {
    ...{ hero, kind: "formed", cells: need, gathered: 0, need, known: false, full: false },
    ...{ gauged: false, amber: 0, guaranteed: false, arrival: false, rank: "standard", boosts: 0 },
  };
}
