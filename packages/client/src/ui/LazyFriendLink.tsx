import { useSyncExternalStore } from "react";
import type { FriendDoor } from "../game/friendDesk";
import { createPart } from "../game/lazyPart";
import type { Lang } from "../game/text";
import { OnDemand } from "./OnDemand";

const sheet = createPart(() =>
  import("./FriendLinkSheet").then((module) => module.FriendLinkSheet),
);

const never = () => () => undefined;
const none = (): null => null;

export function FriendLink({
  lang,
  desk,
}: {
  readonly lang: Lang;
  readonly desk: FriendDoor | null;
}) {
  const code = useSyncExternalStore(desk?.link.subscribe ?? never, desk?.link.read ?? none);
  if (desk === null || code === null) return null;
  const { ask, link, store } = desk;
  const onDone = (): void => {
    link.set(null);
  };
  return <OnDemand part={sheet} props={{ lang, store, ask, code, onDone }} sheet />;
}
