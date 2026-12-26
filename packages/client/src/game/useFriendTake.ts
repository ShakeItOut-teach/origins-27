import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { openFriendChests } from "./friendTake";
import type { FriendScene } from "./friendTake";
import type { FriendsBook } from "./friendsBook";
import type { GameStore } from "./store";

export type TakeNote = "stored" | "refused" | "unanswered";

export function useFriendTake(props: {
  readonly store: Pick<
    GameStore,
    "subscribe" | "getState" | "send" | "takeFriendChests" | "getFriendTaking"
  >;
  readonly book: FriendsBook | null;
  readonly onScene: (scene: FriendScene) => void;
}): {
  readonly taking: boolean;
  readonly note: TakeNote | null;
  readonly take: (count: number) => void;
} {
  const { store, book, onScene } = props;
  const taking = useSyncExternalStore(
    store.subscribe,
    store.getFriendTaking,
    store.getFriendTaking,
  );
  const [said, setSaid] = useState<TakeNote | null>(null);
  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);
  const take = (count: number): void => {
    setSaid(null);
    void store.takeFriendChests().then((taken) => {
      if (taken) book?.taken();
      else void book?.open();
      if (!here.current) return;
      const scene = taken ? openFriendChests(store, count) : null;
      if (scene !== null) onScene(scene);
      else setSaid(taken ? "stored" : "refused");
    });
  };
  return {
    taking: taking !== "none",
    note: taking === "unanswered" ? taking : said,
    take,
  };
}
