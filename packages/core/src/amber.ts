/**
 * L'ambre (ADR 0135) : elle fait monter les héros. On la trouve en combattant : un peu sur une
 * proie, plus sur un organisme simulé, plus encore sur une autre espèce humaine (attaque gagnée,
 * attaque repoussée), et une de plus par tant de cellules ennemies tuées. Elle se compte avec le
 * bilan des combats du jour.
 */
import { HEROES } from "@o27/data";
import { trackDaily } from "./daily";
import type { BattleSide, GameEvent, PlayerState } from "./types";

/** Une ambre par tant de cellules qu'un camp a perdues dans un combat. */
function kills(side: BattleSide | undefined, perAmber: number): number {
  const lost = (side?.troops ?? []).reduce((sum, troop) => sum + troop.lost, 0);
  return Math.floor(lost / perAmber);
}

/** Ce que rapporte ce genre d'adversaire : une espèce humaine, ou un organisme simulé. */
function foeRules(versus: boolean | undefined) {
  return versus === true ? HEROES.amber.human : HEROES.amber.simulated;
}

/**
 * L'ambre qu'un événement rapporte. Une autre espèce humaine (`versus`, un duel) rapporte plus
 * qu'un organisme simulé : par victoire, et par cellules tuées.
 */
export function amberOf(event: GameEvent): number {
  if (event.type === "huntReturned") {
    return event.won && !event.cancelled ? HEROES.amber.huntWon : 0;
  }
  if (event.type === "raidReturned") {
    if (!event.won || event.cancelled) return 0;
    const foe = foeRules(event.versus);
    return foe.raidWon + kills(event.battle?.defender, foe.killsPerAmber);
  }
  if (event.type === "attackRepelled") {
    const foe = foeRules(event.versus);
    return foe.defenseWon + kills(event.battle.attacker, foe.killsPerAmber);
  }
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
