import { raidOffer, reachableRivals } from "@o27/core";
import type { PlayerState, Report, Rival } from "@o27/core";
import { essencesOpen, revengeDue } from "@o27/core/hero-page";
import { outOfReach } from "./blocked";

export interface RevengeOffer {
  readonly rival: Rival;
  readonly leftMs: number;
  readonly essences: number | null;
}

export function revengeOffer(
  state: PlayerState,
  rival: Rival,
  isFriend: boolean | null,
): RevengeOffer | null {
  if (isFriend === true || !essencesOpen(state) || outOfReach(state, rival)) return null;
  if (!reachableRivals(state).some(({ id }) => id === rival.id)) return null;
  const { durationMs } = raidOffer(state, rival, state.now);
  const due = revengeDue(state, rival, state.now, durationMs);
  if (due === null) return null;
  const essences = isFriend === null ? null : due.essences;
  return { rival, leftMs: due.until - state.now, essences };
}

export function attackerIn(state: PlayerState, report: Report): Rival | null {
  if (report.kind !== "defense" || !essencesOpen(state)) return null;
  return reachableRivals(state).find(({ id }) => id === report.who) ?? null;
}
