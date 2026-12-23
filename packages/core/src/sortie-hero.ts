import type { HeroId } from "@o27/data";
import { groupsOut } from "./sorties";
import type { GroupSortie } from "./sorties";
import type { PlayerState } from "./types";

export function isHeroAway(state: Pick<PlayerState, "sorties">, hero: HeroId | null): boolean {
  return hero !== null && groupsOut(state).some((sortie) => sortie.leader === hero);
}

export function leaderAway(state: PlayerState): boolean {
  return isHeroAway(state, state.heroes.offense);
}

export function leaderOf(state: PlayerState): { readonly leader?: HeroId } {
  const hero = state.heroes.offense;
  return hero === null || isHeroAway(state, hero) ? {} : { leader: hero };
}

export function departing(state: PlayerState): PlayerState {
  return leaderAway(state) ? { ...state, heroes: { ...state.heroes, offense: null } } : state;
}

export function ledBy(state: PlayerState, sortie: GroupSortie): PlayerState {
  const { defense } = state.heroes;
  return {
    ...state,
    sorties: [],
    heroes: {
      ...state.heroes,
      offense: sortie.leader ?? null,
      defense: isHeroAway(state, defense) ? null : defense,
    },
  };
}
