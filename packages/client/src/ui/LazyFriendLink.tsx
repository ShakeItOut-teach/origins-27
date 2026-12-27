import { useSyncExternalStore } from "react";
import type { AskFriends } from "../game/friendsBook";
import { createPart } from "../game/lazyPart";
import type { PlayedLink } from "../game/playedLink";
import type { GameStore } from "../game/store";
import type { Lang } from "../game/text";
import { OnDemand } from "./OnDemand";

const sheet = createPart(() =>
  import("./FriendLinkSheet").then((module) => module.FriendLinkSheet),
);

export function FriendLink(props: {
  readonly lang: Lang;
  readonly store: GameStore;
  readonly link: PlayedLink;
  readonly ask: AskFriends;
}) {
  const { lang, store, link, ask } = props;
  const code = useSyncExternalStore(link.subscribe, link.read);
  if (code === null) return null;
  const onDone = (): void => {
    link.set(null);
  };
  return <OnDemand part={sheet} props={{ lang, store, ask, code, onDone }} sheet />;
}
