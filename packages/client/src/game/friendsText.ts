import { UNLOCKS, elementTier } from "@o27/data";
import type { TextKey } from "@o27/data";
import { enFriendsPage, frFriendsPage } from "@o27/data/friends-page";
import type { FriendsPageTextKey } from "@o27/data/friends-page";
import { fillText } from "./text";
import type { Lang } from "./text";

const TEXTS = { fr: frFriendsPage, en: enFriendsPage } as const;

export const SOMEONE: TextKey = "friends.raided.someone";

export function friendsText(
  lang: Lang,
  key: FriendsPageTextKey,
  holes: Readonly<Record<string, string | number>> = {},
): string {
  return fillText(TEXTS[lang][key], holes);
}

export function harvestsToCount(): number {
  const unlock = UNLOCKS.find(({ tier }) => tier === elementTier("friends"));
  const condition = unlock?.condition;
  return condition !== undefined && condition !== null && "atLeast" in condition
    ? condition.atLeast
    : 0;
}
