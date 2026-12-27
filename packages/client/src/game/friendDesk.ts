import { createContext } from "react";
import type { AskFriends } from "./friendsBook";
import type { PlayedLink } from "./playedLink";
import type { GameStore } from "./store";

export interface FriendDesk {
  readonly ask: AskFriends;
  readonly store: Pick<GameStore, "friendPageAsked" | "friendRequestSeen">;
}

export interface FriendDoor extends FriendDesk {
  readonly store: GameStore;
  readonly link: PlayedLink;
}

export const Friends = createContext<FriendDesk | null>(null);
