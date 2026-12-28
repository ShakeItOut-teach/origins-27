import { BALANCE } from "@o27/data";
import type { PlayerState } from "./types";

export function raidEnergy(state: Pick<PlayerState, "firstRaidDone">): number {
  const { energy, firstEnergy } = BALANCE.rivals.raid;
  return state.firstRaidDone ? energy : firstEnergy;
}
