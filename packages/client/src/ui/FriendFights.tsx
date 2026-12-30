import type { PlayerState } from "@o27/core";
import { essencesOpen } from "@o27/core/hero-page";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { FriendLink } from "../game/useFriendBond";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly className: string;
  readonly isKnown: boolean;
  readonly link?: Pick<FriendLink, "isFriend"> | null;
  readonly isAway?: boolean;
}

export function FriendFights({ state, lang, className, isKnown, link, isAway = false }: Props) {
  if (!(isKnown || link?.isFriend === true) || isAway || !essencesOpen(state)) return null;
  return (
    <p className={className} data-testid="friend-fights">
      {translate(lang, "essence.friend")}
    </p>
  );
}
