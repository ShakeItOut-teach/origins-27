import type { PlayerState } from "@o27/core";
import { useState } from "react";
import { sameShown } from "./motion";

const lookOf = ({ seed, mutations, organelles, pigment }: PlayerState) => ({
  ...{ seed, mutations, organelles, pigment },
});

export function useCellLook(state: PlayerState): PlayerState {
  const [shown, setShown] = useState(state);
  if (sameShown(lookOf(shown), lookOf(state))) return shown;
  setShown(state);
  return state;
}
