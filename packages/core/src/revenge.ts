import { FIGHT_ESSENCES } from "@o27/data";
import { REVENGE_MS, attackToAvenge, essencesOpen, paidToday } from "./fight-essences";
import type { Rival } from "./rivals";
import { sortieTo, sortiesOf } from "./sorties";
import type { PlayerState } from "./types";
import { seasonDay, seasonEndsAt } from "./unlock";

export interface RevengeDue {
  readonly until: number;
  readonly essences: number;
}

function revengesBackOn(state: PlayerState, day: number): number {
  return sortiesOf(state, "raid").filter(
    (raid) =>
      raid.avenges !== undefined &&
      raid.friend !== true &&
      !raid.cancelled &&
      raid.outcome?.won !== false &&
      seasonDay(state, raid.returnsAt) === day,
  ).length;
}

export function revengeDue(
  state: PlayerState,
  rival: Pick<Rival, "id" | "human">,
  at: number,
  durationMs: number,
): RevengeDue | null {
  if (!essencesOpen(state) || sortieTo(state, rival.id) !== null) return null;
  const attackedAt = attackToAvenge(state, rival.id, rival.human, at);
  const backAt = at + durationMs;
  if (attackedAt === null || backAt > seasonEndsAt(state)) return null;
  const { essences, perDay } = FIGHT_ESSENCES.gains.revenge;
  const coming = revengesBackOn(state, seasonDay(state, backAt));
  if (paidToday(state, "revenge", backAt) + coming >= perDay) return null;
  return { until: attackedAt + REVENGE_MS, essences };
}
