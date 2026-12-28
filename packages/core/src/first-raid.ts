import { BALANCE } from "@o27/data";
import { firstSortie } from "./sorties";
import { claimTutorial } from "./tutorials";
import type { PlayerState, Step } from "./types";

export function firstRaidOffered(state: PlayerState): boolean {
  return (
    !state.tutorialRewards.includes("Attack") &&
    state.beatenRivals.length === 0 &&
    firstSortie(state, "raid") === null &&
    !state.reports.some((report) => report.kind === "raid")
  );
}

export function raidEnergy(state: PlayerState): number {
  const { energy, firstEnergy } = BALANCE.rivals.raid;
  return firstRaidOffered(state) ? firstEnergy : energy;
}

export function takeFirstRaid(state: PlayerState): Step {
  if (!firstRaidOffered(state)) return { state, events: [] };
  const claimed = claimTutorial(state, "Attack");
  return "error" in claimed ? { state, events: [] } : claimed;
}
