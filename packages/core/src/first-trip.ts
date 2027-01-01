import { BALANCE, elementTier } from "@o27/data";
import type { Rival } from "./rivals";
import { departing } from "./sortie-hero";
import { travelMs } from "./stats";
import type { PlayerState } from "./types";

export function raidTripMs(state: PlayerState, rival: Pick<Rival, "human" | "steps">): number {
  const { stepSeconds, firstSeconds } = BALANCE.rivals.raid;
  const ordinary =
    travelMs(departing(state), stepSeconds * rival.steps * 1000) +
    BALANCE.hunt.strikeWindowSeconds * 1000;
  const first = !rival.human && !state.firstRaidDone && state.tier <= elementTier("rivals");
  return first ? Math.min(ordinary, firstSeconds * 1000) : ordinary;
}
