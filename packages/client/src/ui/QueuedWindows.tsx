import type { PlayerState } from "@o27/core";
import type { ComponentProps } from "react";
import type { GameStore } from "../game/store";
import type { Lang } from "../game/text";
import type { ReturnNews } from "../game/useReturnNews";
import { GenesOpen } from "./GenesOpen";
import { FriendLink } from "./LazyFriendLink";

export function QueuedWindows(props: {
  readonly news: Pick<ReturnNews, "pending">;
  readonly announcing: boolean;
  readonly state: PlayerState;
  readonly store: GameStore;
  readonly lang: Lang;
  readonly onGo: ComponentProps<typeof GenesOpen>["onGo"];
}) {
  const { news, announcing, state, store, lang, onGo } = props;
  return (
    <>
      {announcing && <GenesOpen {...{ lang, onGo }} season={state.seasonStart} />}
      <FriendLink {...{ lang, store }} isHeld={news.pending || announcing} />
    </>
  );
}
