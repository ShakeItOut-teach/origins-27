import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { FirstRaidGesture } from "@o27/data";

export function firstRaidMeasure(
  before: PlayerState,
  after: PlayerState,
): Readonly<Partial<Record<FirstRaidGesture, number>>> {
  if (before.firstRaidDone || !after.firstRaidDone) return {};
  return before.energy < BALANCE.rivals.raid.energy
    ? { raidFirst: 1, raidFirstTired: 1 }
    : { raidFirst: 1 };
}
