import { humanCard, speciesOf, withCrowd } from "@o27/core";
import type { PlayerState } from "@o27/core";

export const NAME_HELD_MS = 90_000;

export function named(state: PlayerState, name: string | null): PlayerState {
  const cards = state.crowd?.cards ?? [];
  const mine = cards.find(({ slot }) => slot === state.slot) ?? humanCard(state);
  const { species, ...card } = mine;
  if (name === null && species === undefined) return state;
  if (name !== null && species !== undefined && mine.name === name) return state;
  const latin = species ?? speciesOf(state).name;
  const next = name === null ? { ...card, name: latin } : { ...card, name, species: latin };
  return withCrowd(state, {
    ...state.crowd,
    cards: [...cards.filter(({ slot }) => slot !== state.slot), next].sort(
      (one, other) => one.slot - other.slot,
    ),
  });
}

export interface OwnName {
  readonly take: (state: PlayerState, name: string | null) => PlayerState;
  readonly keep: (state: PlayerState) => PlayerState;
}

export function ownName(): OwnName {
  let held: { readonly name: string | null; readonly until: number } | null = null;
  return {
    take(state, name) {
      held = { name, until: state.now + NAME_HELD_MS };
      return named(state, name);
    },
    keep: (state) => (held === null || state.now > held.until ? state : named(state, held.name)),
  };
}
