import { describeCreature } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useMemo } from "react";

export interface OwnCell {
  readonly hue: number;
  readonly seed: number;
}

export function useOwnCell(state: PlayerState): OwnCell {
  const { hue } = describeCreature(state);
  const seed = state.slot;
  return useMemo(() => ({ hue, seed }), [hue, seed]);
}
