import { useSyncExternalStore } from "react";
import type { GameStore } from "./store";
import type { Waiting } from "./tabs";

export type FriendCounts = Pick<GameStore, "subscribe" | "getFriendChests" | "getFriendRequests">;

const never = () => () => undefined;
const none = (): number => 0;

function useCount(store: FriendCounts | undefined, read: (() => number) | undefined): number {
  return useSyncExternalStore(store?.subscribe ?? never, read ?? none, read ?? none);
}

export function useFriendWaiting(store: FriendCounts | undefined): Waiting {
  const chests = useCount(store, store?.getFriendChests);
  const requests = useCount(store, store?.getFriendRequests);
  return { count: chests + requests, tone: requests > 0 ? "request" : "reward" };
}
