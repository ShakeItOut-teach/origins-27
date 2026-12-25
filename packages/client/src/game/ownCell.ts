import { describeCreature } from "@o27/core";
import type { PlayerState } from "@o27/core";

export interface OwnCell {
  readonly hue: number;
  readonly seed: number;
}

export function ownCell(state: PlayerState): OwnCell {
  return { hue: describeCreature(state).hue, seed: state.slot };
}
