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
  readonly take: (state: PlayerState, name: string | null, chosenAt: number | null) => PlayerState;
  readonly keep: (state: PlayerState) => PlayerState;
}

interface Held {
  readonly name: string | null;
  readonly seed: number;
  readonly until: number;
}

export function ownName(): OwnName {
  let held: Held | null = null;
  return {
    take(state, name, chosenAt) {
      held = chosenAt === null ? null : { name, seed: state.seed, until: chosenAt + NAME_HELD_MS };
      return named(state, name);
    },
    keep: (state) =>
      held === null || state.seed !== held.seed || state.now > held.until
        ? state
        : named(state, held.name),
  };
}
