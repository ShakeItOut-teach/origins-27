import { trackWins } from "./contest-wins";
import { trackDaily } from "./daily";
import { amberOf } from "./experience";
import { trackEssences } from "./fight-essences";
import { teachHeroes } from "./hero-growth";
import type { GameEvent, PlayerState, Step } from "./types";

export function trackAmber(state: PlayerState, events: readonly GameEvent[]): PlayerState {
  const amber = events.reduce((sum, event) => sum + amberOf(event), 0);
  if (amber === 0) return state;
  return { ...state, heroes: { ...state.heroes, amber: state.heroes.amber + amber } };
}

export function trackFights(state: PlayerState, events: readonly GameEvent[]): Step {
  const taught = teachHeroes(
    trackAmber(trackDaily(trackWins(state, events), events), events),
    events,
  );
  return trackEssences(taught.state, taught.events);
}
