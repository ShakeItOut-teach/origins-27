/**
 * La récompense d'un tuto (ADR 0070) : un petit cadeau quand un tuto est fini pour la première
 * fois. Le moteur fixe le montant et le refuse au-delà d'une fois par saison ou avant le chapitre
 * du tuto ; il ne sait pas si le tuto a vraiment été fait (risque accepté, ADR 0070). Ici, on dit
 * quand la demander et ce qu'il faut montrer sur « À savoir ».
 */
import type { OrderResult } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import type { Order, ResourceId, TutorialId } from "@o27/data";
import type { TutorialSession } from "./tutorialRun";

export interface TutorialReward {
  readonly id: TutorialId;
  /** En unités entières. */
  readonly loot: Readonly<Record<ResourceId, number>>;
}

/** Le tuto qui vient d'être fini pour la première fois ; rejoué ou passé, il ne rapporte rien. */
export function rewardDue(before: TutorialSession, after: TutorialSession): TutorialId | null {
  const know = after.know;
  if (know === null || know === before.know || know.replay === true) return null;
  return know.id;
}

/** Demande la récompense : ce que le moteur a donné, ou rien s'il l'a refusée (déjà reçue). */
export function claimReward(
  id: TutorialId,
  send: (order: Order) => OrderResult,
): TutorialReward | null {
  const result = send({ type: "claimTutorial", tutorial: id });
  if (!result.ok) return null;
  for (const event of result.events) {
    if (event.type === "tutorialRewarded") return { id, loot: event.loot };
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

/** La récompense à montrer sur « À savoir » : celle du tuto qu'il raconte, pas rejoué. */
export function shownReward(
  reward: TutorialReward | null,
  session: TutorialSession,
): TutorialReward | null {
  const know = session.know;
  if (reward === null || know === null || know.replay === true) return null;
  return reward.id === know.id ? reward : null;
}
