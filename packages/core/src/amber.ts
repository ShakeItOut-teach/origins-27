/**
 * L'ambre (ADR 0135) : elle fait monter les héros. On la trouve en combattant : un peu sur une
 * proie, plus sur un organisme simulé, plus encore sur une autre espèce humaine (attaque gagnée,
 * attaque repoussée), et une de plus par tant de cellules ennemies tuées. Elle se compte avec le
 * bilan des combats du jour.
 */
import { trackDaily } from "./daily";
import { amberOf } from "./experience";
import type { GameEvent, PlayerState } from "./types";

/** Ajoute l'ambre gagnée par ces événements. */
export function trackAmber(state: PlayerState, events: readonly GameEvent[]): PlayerState {
  const amber = events.reduce((sum, event) => sum + amberOf(event), 0);
  if (amber === 0) return state;
  return { ...state, heroes: { ...state.heroes, amber: state.heroes.amber + amber } };
}

/** Ce que les combats laissent : le bilan du jour (la Gazette) et l'ambre des héros. */
export function trackFights(state: PlayerState, events: readonly GameEvent[]): PlayerState {
  return trackAmber(trackDaily(state, events), events);
}
