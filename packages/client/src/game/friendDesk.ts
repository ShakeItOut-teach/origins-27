import { createContext } from "react";
import type { BookDesk } from "./friendsBook";
import type { PlayedLink } from "./playedLink";
import type { GameStore } from "./store";

export interface FriendDesk extends BookDesk {
  readonly store: Pick<GameStore, "friendPageAsked" | "friendRequestSeen">;
  readonly link: PlayedLink;
}

export const Friends = createContext<FriendDesk | null>(null);
