import type { FriendArrival } from "@o27/data";
import { FriendHostReadSchema } from "@o27/data/friends-page";
import type { FriendHostRead, FriendsPageTextKey } from "@o27/data/friends-page";
import type { AskFriends } from "./friendsBook";

export const INVITED_TEXT = {
  near: "friends.invited.near",
  far: "friends.invited.near",
  close: "friends.invited.near",
  guest: "friends.invited.guest",
  full: "friends.invited.full",
  elsewhere: "friends.invited.elsewhere",
} as const satisfies Readonly<Record<FriendArrival, FriendsPageTextKey>>;

export async function askHost(ask: AskFriends, code: string): Promise<FriendHostRead | null> {
  try {
    const response = await ask({ regarder: code });
    if (!response.ok) return null;
    const read = FriendHostReadSchema.safeParse(await response.json());
    return read.success ? read.data.host : null;
  } catch {
    return null;
  }
}
