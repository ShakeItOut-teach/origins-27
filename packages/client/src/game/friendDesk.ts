import { createContext } from "react";
import type { AskFriends } from "./friendsBook";
import type { GameStore } from "./store";

export interface FriendDesk {
  readonly ask: AskFriends;
  readonly store: Pick<GameStore, "friendPageAsked" | "friendRequestSeen">;
}

export const Friends = createContext<FriendDesk | null>(null);
