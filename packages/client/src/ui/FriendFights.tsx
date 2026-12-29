import type { PlayerState } from "@o27/core";
import { essencesOpen } from "@o27/core/hero-page";
import type { FriendChoice } from "../game/friendBond";
import { translate } from "../game/text";
import type { Lang } from "../game/text";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly className: string;
  readonly isKnown: boolean;
  readonly link?: { readonly choice: Pick<FriendChoice, "act"> } | null;
  readonly isAway?: boolean;
}

export function FriendFights({ state, lang, className, isKnown, link, isAway = false }: Props) {
  const isFriend = isKnown || link?.choice.act === "end";
  if (!isFriend || isAway || !essencesOpen(state)) return null;
  return (
    <p className={className} data-testid="friend-fights">
      {translate(lang, "essence.friend")}
    </p>
  );
}
