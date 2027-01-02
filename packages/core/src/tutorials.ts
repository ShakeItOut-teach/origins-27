/**
 * La récompense des tutos (ADR 0070) : un petit cadeau, une seule fois par tuto et par saison.
 * Il ne donne une ressource qu'à partir du chapitre où son compteur s'ouvre : finir « Récolter »
 * ne fait pas apparaître de protéines (règle F-03). Il grandit avec le chapitre : divisé par
 * `TUTORIAL_REWARD_STEP` pour chaque chapitre avant celui des quêtes du jour. Un tuto d'un
 * chapitre pas encore ouvert ne rapporte rien : son ordre est refusé.
 */
import {
  RESOURCE_IDS,
  TUTORIALS,
  TUTORIAL_REWARD,
  TUTORIAL_REWARD_COUNTERS,
  TUTORIAL_REWARD_FULL_AT,
  TUTORIAL_REWARD_STEP,
  elementTier,
  tutorialChapter,
} from "@o27/data";
import type { PaidTutorial, ResourceId, TutorialId } from "@o27/data";
import { MICRO } from "./types";
import type { OrderErrorCode, PlayerState, Step } from "./types";
import { openTier } from "./unlock";

type Outcome = Step | { readonly error: OrderErrorCode };

function chapterOf(id: TutorialId): number {
  const tutorial = TUTORIALS.find((entry) => entry.id === id);
  return tutorial === undefined ? Number.POSITIVE_INFINITY : tutorialChapter(tutorial);
}

/** Ce que rapporte un tuto, en unités entières : rien d'une ressource pas encore à l'écran. */
export function tutorialLoot(id: TutorialId): Readonly<Record<ResourceId, number>> {
  const gift = TUTORIALS.find((entry) => entry.id === id)?.gift;
  if (gift !== undefined) return { ...gift, proteins: 0 };
  const chapter = chapterOf(id);
  const share = TUTORIAL_REWARD_STEP ** Math.max(0, elementTier(TUTORIAL_REWARD_FULL_AT) - chapter);
  const amount = (resource: ResourceId): number =>
    chapter >= elementTier(TUTORIAL_REWARD_COUNTERS[resource])
      ? Math.floor(TUTORIAL_REWARD[resource] / share)
      : 0;
  return { sugar: amount("sugar"), bricks: amount("bricks"), proteins: amount("proteins") };
}

export function claimTutorial(state: PlayerState, paid: PaidTutorial): Outcome {
  const id = TUTORIALS.find((entry) => entry.id === paid)?.id;
  if (id === undefined || chapterOf(id) > openTier(state)) return { error: "locked" };
  if (state.tutorialRewards.includes(id)) return { error: "alreadyClaimed" };
  const loot = tutorialLoot(id);
  const resources = { ...state.resources };
  for (const resource of RESOURCE_IDS) resources[resource] += loot[resource] * MICRO;
  return {
    state: { ...state, resources, tutorialRewards: [...state.tutorialRewards, id] },
    events: [{ type: "tutorialRewarded", at: state.now, tutorial: id, loot }],
  };
}
