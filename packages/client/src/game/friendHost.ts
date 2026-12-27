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

type HostAnswer = FriendHostRead | null | "lost";

async function hostAnswer(ask: AskFriends, code: string): Promise<HostAnswer> {
  try {
    const response = await ask({ regarder: code });
    if (!response.ok) return "lost";
    const read = FriendHostReadSchema.safeParse(await response.json());
    return read.success ? read.data.host : "lost";
  } catch {
    return "lost";
  }
}

export async function askHost(ask: AskFriends, code: string): Promise<FriendHostRead | null> {
  const host = await hostAnswer(ask, code);
  return host === "lost" ? null : host;
}

export type HostPlace =
  | { readonly kind: "lost" }
  | { readonly kind: "silent" }
  | { readonly kind: "here"; readonly slot: number; readonly name: string | null }
  | { readonly kind: "otherOcean"; readonly host: FriendHostRead };

export async function placeHost(ask: AskFriends, code: string): Promise<HostPlace> {
  const host = await hostAnswer(ask, code);
  if (host === "lost" || host?.slot === null) return { kind: "lost" };
  if (host?.slot !== undefined) return { kind: "here", slot: host.slot, name: host.name };
  return host?.otherOcean === true ? { kind: "otherOcean", host } : { kind: "silent" };
}
