/**
 * L'ambre (ADR 0135) : elle fait monter les héros. On la trouve en combattant : un peu sur une
 * proie, plus sur un ennemi (attaque gagnée, attaque repoussée), et une de plus par tant de
 * cellules ennemies tuées. Elle se compte avec le bilan des combats du jour.
 */
import { HEROES } from "@o27/data";
import { trackDaily } from "./daily";
import type { BattleSide, GameEvent, PlayerState } from "./types";

/** Les cellules qu'un camp a perdues dans un combat. */
function killed(side: BattleSide | undefined): number {
  return (side?.troops ?? []).reduce((sum, troop) => sum + troop.lost, 0);
}

/** L'ambre qu'un événement rapporte. */
export function amberOf(event: GameEvent): number {
  const rules = HEROES.amber;
  const kills = (side: BattleSide | undefined) => Math.floor(killed(side) / rules.killsPerAmber);
  if (event.type === "huntReturned") return event.won && !event.cancelled ? rules.huntWon : 0;
  if (event.type === "raidReturned") {
    return event.won && !event.cancelled ? rules.raidWon + kills(event.battle?.defender) : 0;
  }
  if (event.type === "attackRepelled") return rules.defenseWon + kills(event.battle.attacker);
  return 0;
}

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
