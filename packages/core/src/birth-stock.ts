import { BALANCE } from "@o27/data";
import { MICRO } from "./types";
import type { PlayerState } from "./types";

const FIRST_VERSION_BORN_WITH_STOCK = 57;

const hasBuilt = ({ construction, counters, organelles }: PlayerState): boolean =>
  construction !== null || counters.organellesBuilt > 0 || organelles.mitochondrion > 0;

export function birthStock(): PlayerState["resources"] {
  const { sugar, bricks } = BALANCE.birth;
  return { sugar: sugar * MICRO, bricks: bricks * MICRO, proteins: 0 };
}

export function withBirthStock(version: number, state: PlayerState): PlayerState {
  if (version >= FIRST_VERSION_BORN_WITH_STOCK || hasBuilt(state)) return state;
  const { resources } = state;
  const born = birthStock();
  const sugar = Math.max(resources.sugar, born.sugar);
  const bricks = Math.max(resources.bricks, born.bricks);
  return { ...state, resources: { ...resources, sugar, bricks } };
}

export function markPlayed(state: PlayerState): PlayerState {
  if (state.counters.harvests > 0 || !hasBuilt(state)) return state;
  return { ...state, counters: { ...state.counters, harvests: 1 } };
}
