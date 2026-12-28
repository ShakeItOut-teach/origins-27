import type { GameEvent, OrderResult } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import type { Order, ResourceId, TutorialId } from "@o27/data";
import { isCardless } from "./tutorial";
import type { TutorialSession } from "./tutorialRun";

export interface TutorialReward {
  readonly id: TutorialId;
  /** En unités entières. */
  readonly loot: Readonly<Record<ResourceId, number>>;
}

export function rewardDue(before: TutorialSession, after: TutorialSession): TutorialId | null {
  const know = after.know;
  if (know === null || know === before.know || know.replay === true) return null;
  return know.id;
}

/** Demande la récompense : ce que le moteur a donné, ou rien s'il l'a refusée (déjà reçue). */
export function claimReward(
  id: TutorialId,
  send: (order: Order) => OrderResult,
  events: readonly GameEvent[] = [],
): TutorialReward | null {
  const given = rewardIn(id, events);
  if (given !== null) return given;
  const result = send({ type: "claimTutorial", tutorial: id });
  return result.ok ? rewardIn(id, result.events) : null;
}

function rewardIn(id: TutorialId, events: readonly GameEvent[]): TutorialReward | null {
  for (const event of events) {
    if (event.type === "tutorialRewarded" && event.tutorial === id) return { id, loot: event.loot };
  }
  return null;
}

/** Les gains à montrer, dans l'ordre des compteurs, sans ceux qui sont nuls. */
export function rewardGains(
  reward: TutorialReward,
): { readonly resource: ResourceId; readonly amount: number }[] {
  return RESOURCE_IDS.filter((resource) => reward.loot[resource] > 0).map((resource) => ({
    resource,
    amount: reward.loot[resource],
  }));
}

export function shownReward(
  reward: TutorialReward | null,
  session: TutorialSession,
): TutorialReward | null {
  const know = session.know;
  if (reward === null || know?.replay === true) return null;
  if (know === null) return isCardless(reward.id) ? reward : null;
  return reward.id === know.id ? reward : null;
}
