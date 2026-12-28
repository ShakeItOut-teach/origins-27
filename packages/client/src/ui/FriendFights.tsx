import type { PlayerState } from "@o27/core";
import { essencesOpen } from "@o27/core/hero-page";
import { translate } from "../game/text";
import type { Lang } from "../game/text";

export function FriendFights(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly className: string;
}) {
  if (!essencesOpen(props.state)) return null;
  return (
    <p className={props.className} data-testid="friend-fights">
      {translate(props.lang, "essence.friend")}
    </p>
  );
}
