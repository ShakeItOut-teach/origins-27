import { z } from "zod";

export const FRIEND_CODE_SIGNS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const FRIEND_CODE_LENGTH = 6;
export const FriendCodeSchema = z.string().regex(/^[A-HJKMNP-Z2-9]{6}$/);

const RowNumberSchema = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);

export const FriendsRequestSchema = z.union([
  z.strictObject({ regarder: FriendCodeSchema }),
  z.strictObject({ finir: RowNumberSchema }),
  z.strictObject({ vues: RowNumberSchema }),
  z.strictObject({}),
]);
export type FriendsRequest = z.infer<typeof FriendsRequestSchema>;

export const FriendRulesSchema = z.strictObject({
  maxFriends: z.number().int().positive().max(100),
  inviteeChests: z.number().int().positive().max(10),
  newsKeepDays: z.number().int().positive().max(400),
  newsShown: z.number().int().positive().max(100),
});
export type FriendRules = z.infer<typeof FriendRulesSchema>;

export const FRIENDS: FriendRules = FriendRulesSchema.parse({
  maxFriends: 30,
  inviteeChests: 1,
  newsKeepDays: 30,
  newsShown: 50,
});

export const FRIEND_ARRIVALS = ["near", "far", "close", "guest", "full", "elsewhere"] as const;
export type FriendArrival = (typeof FRIEND_ARRIVALS)[number];

export const FRIEND_ARRIVAL_GESTURES = {
  near: "friendBornNear",
  far: "friendBornFar",
  close: "friendBornClose",
  guest: "friendBornGuest",
  full: "friendBornFull",
  elsewhere: "friendBornElsewhere",
} as const satisfies Readonly<Record<FriendArrival, string>>;
export type FriendArrivalGesture = (typeof FRIEND_ARRIVAL_GESTURES)[FriendArrival];
