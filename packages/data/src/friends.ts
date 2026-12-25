import { z } from "zod";

export const FriendCodeSchema = z.string().regex(/^[A-HJKMNP-Z2-9]{6}$/);

export const FriendRulesSchema = z.strictObject({
  maxFriends: z.number().int().positive().max(100),
  inviteeChests: z.number().int().positive().max(10),
});
export type FriendRules = z.infer<typeof FriendRulesSchema>;

export const FRIENDS: FriendRules = FriendRulesSchema.parse({ maxFriends: 30, inviteeChests: 1 });

export const FRIEND_ARRIVALS = ["near", "far", "close", "guest", "full", "elsewhere"] as const;
export type FriendArrival = (typeof FRIEND_ARRIVALS)[number];

export const FRIEND_ARRIVAL_GESTURES: Readonly<Record<FriendArrival, string>> = {
  near: "friendBornNear",
  far: "friendBornFar",
  close: "friendBornClose",
  guest: "friendBornGuest",
  full: "friendBornFull",
  elsewhere: "friendBornElsewhere",
};
