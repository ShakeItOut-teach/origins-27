import type { PlayerState } from "@o27/core";
import { essencesOf } from "@o27/core/hero-page";
import { deviceShelf, readJson, writeJson } from "./shelf";
import type { Shelf } from "./shelf";
import { isOrderOpen } from "./unlock";

const FOLLOW_SEEN_KEY = "o27.suivre-vu.v1";

const waitingIn = (state: PlayerState): number =>
  isOrderOpen("followHero", state.tier) ? (state.heroes.essences?.waiting ?? 0) : 0;

const markOf = (state: PlayerState): string => {
  const { day, paid } = essencesOf(state.heroes);
  const gains = Object.values(paid).reduce((sum, count) => sum + count, 0);
  return [state.seed, state.seasonStart, day, gains].join("/");
};

export function followWaits(state: PlayerState, shelf: Shelf | null = deviceShelf()): boolean {
  return waitingIn(state) > 0 && readJson(shelf, FOLLOW_SEEN_KEY) !== markOf(state);
}

export function followSeen(state: PlayerState, shelf: Shelf | null = deviceShelf()): void {
  if (waitingIn(state) > 0) writeJson(shelf, FOLLOW_SEEN_KEY, markOf(state));
}
