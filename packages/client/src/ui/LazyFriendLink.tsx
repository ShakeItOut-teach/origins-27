import { useContext, useSyncExternalStore } from "react";
import { Friends } from "../game/friendDesk";
import { createPart } from "../game/lazyPart";
import type { GameStore } from "../game/store";
import type { Lang } from "../game/text";
import { OnDemand } from "./OnDemand";

const sheet = createPart(() =>
  import("./FriendLinkSheet").then((module) => module.FriendLinkSheet),
);

const never = () => () => undefined;
const none = (): null => null;

export function FriendLink({
  lang,
  store,
  isHeld,
}: {
  readonly lang: Lang;
  readonly store: Pick<GameStore, "subscribe" | "getState">;
  readonly isHeld: boolean;
}) {
  const desk = useContext(Friends);
  const code = useSyncExternalStore(desk?.link.subscribe ?? never, desk?.link.read ?? none);
  if (desk === null || code === null) return null;
  const { ask, link } = desk;
  const onDone = (): void => {
    link.set(null);
  };
  const props = { lang, store, ask, code, isHeld, onDone };
  return <OnDemand part={sheet} props={props} sheet isHeld={isHeld} onDismiss={onDone} />;
}
