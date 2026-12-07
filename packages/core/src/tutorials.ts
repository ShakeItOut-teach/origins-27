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
  UNLOCKS,
  tutorialChapter,
} from "@o27/data";
import type { ResourceId, TutorialId, UiElementId } from "@o27/data";
import { MICRO } from "./types";
import type { OrderErrorCode, PlayerState, Step } from "./types";

type Outcome = Step | { readonly error: OrderErrorCode };

function chapterOf(id: TutorialId): number {
  const tutorial = TUTORIALS.find((entry) => entry.id === id);
  return tutorial === undefined ? Number.POSITIVE_INFINITY : tutorialChapter(tutorial);
}

/** Le palier où un élément de l'écran s'ouvre, lu dans la table de déblocage. */
function tierOf(element: UiElementId): number {
  return UNLOCKS.find((unlock) => unlock.ui.includes(element))?.tier ?? Number.POSITIVE_INFINITY;
}

/** Ce que rapporte un tuto, en unités entières : rien d'une ressource pas encore à l'écran. */
export function tutorialLoot(id: TutorialId): Readonly<Record<ResourceId, number>> {
  const chapter = chapterOf(id);
  const share = TUTORIAL_REWARD_STEP ** Math.max(0, tierOf(TUTORIAL_REWARD_FULL_AT) - chapter);
  const amount = (resource: ResourceId): number =>
    chapter >= tierOf(TUTORIAL_REWARD_COUNTERS[resource])
      ? Math.floor(TUTORIAL_REWARD[resource] / share)
      : 0;
  return { sugar: amount("sugar"), bricks: amount("bricks"), proteins: amount("proteins") };
}

export function claimTutorial(state: PlayerState, id: TutorialId): Outcome {
  if (chapterOf(id) > state.tier) return { error: "locked" };
  if (state.tutorialRewards.includes(id)) return { error: "alreadyClaimed" };
  const loot = tutorialLoot(id);
  const resources = { ...state.resources };
  for (const resource of RESOURCE_IDS) resources[resource] += loot[resource] * MICRO;
  return {
    state: { ...state, resources, tutorialRewards: [...state.tutorialRewards, id] },
    events: [{ type: "tutorialRewarded", at: state.now, tutorial: id, loot }],
  };
}
