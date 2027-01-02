import type { PlayerState } from "@o27/core";
import type { HeroId, OrganelleId, TutorialId } from "@o27/data";
import type { GuideTextKey, GuideWait } from "@o27/data/guide";
import type { OpeningShown } from "./openingDesk";
import type { Tab } from "./tabs";

export interface GuideLook {
  readonly state: PlayerState;
  readonly seen: ReadonlySet<string>;
  readonly scene: boolean;
  readonly late: boolean;
  readonly isAttack?: boolean;
  readonly opening?: OpeningShown | null;
}

export type GuideHole = string | number | { readonly ms: number } | { readonly hero: HeroId };

export interface GuideAim {
  readonly at: string | null;
  readonly lit?: string;
  readonly also?: string;
  readonly say: GuideTextKey;
  readonly fill?: Readonly<Record<string, GuideHole>> | undefined;
  readonly ok?: GuideTextKey;
  readonly marks?: boolean;
  readonly waits?: GuideWait;
  readonly words?: boolean;
}

export interface GuideStep {
  readonly id: string;
  readonly chapter: TutorialId;
  readonly done: (look: GuideLook) => boolean;
  readonly aims: (look: GuideLook) => readonly GuideAim[];
  readonly tabs?: readonly Tab[];
  readonly reports?: boolean;
  readonly builds?: OrganelleId;
}
