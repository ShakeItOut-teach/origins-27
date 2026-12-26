import { z } from "zod";

export const FRIEND_CODE_SIGNS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const FRIEND_CODE_LENGTH = 6;
export const FriendCodeSchema = z
  .string()
  .regex(new RegExp(`^[${FRIEND_CODE_SIGNS}]{${String(FRIEND_CODE_LENGTH)}}$`));

export const FriendRulesSchema = z.strictObject({
  maxFriends: z.number().int().positive().max(100),
  inviteeChests: z.number().int().positive().max(10),
  newsKeepDays: z.number().int().positive().max(400),
  newsShown: z.number().int().positive().max(100),
  countTier: z.number().int().positive().max(20),
  chestsPerFriend: z.number().int().positive().max(10),
  paidPerSeason: z.number().int().positive().max(100),
  bonusAt: z.number().int().positive().max(100),
  bonusChests: z.number().int().positive().max(100),
  pendingInvitations: z.number().int().positive().max(1000),
});
export type FriendRules = z.infer<typeof FriendRulesSchema>;

export const FRIENDS: FriendRules = FriendRulesSchema.parse({
  maxFriends: 30,
  inviteeChests: 1,
  newsKeepDays: 30,
  newsShown: 50,
  countTier: 4,
  chestsPerFriend: 1,
  paidPerSeason: 30,
  bonusAt: 10,
  bonusChests: 10,
  pendingInvitations: 300,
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

export const FRIEND_CHEST_GESTURES = [
  "friendCounted",
  "friendSameAddress",
  "friendTenth",
  "friendThirtieth",
  "friendChestsTaken",
] as const;
export type FriendChestGesture = (typeof FRIEND_CHEST_GESTURES)[number];

export const FRIEND_LINK_GESTURES = ["friendCodeGiven", "friendEnded"] as const;
export type FriendLinkGesture = (typeof FRIEND_LINK_GESTURES)[number];

export const FRIEND_SCREEN_GESTURES = [
  "friendsOpen",
  "friendLinkCopied",
  "friendLinkShared",
  "friendQrOpen",
  "friendListOpen",
  "friendSheet",
  "friendRaidedSheet",
  "legendFriends",
] as const;

export const FRIEND_RAIDED_GESTURE = "friendRaidedWarned";

export const FriendChestsReadSchema = z.number().int().min(0).catch(0);

const NO_FRIEND_RAIDS = { raiding: [], raidedBy: [] };
const PlaceNumberSchema = z.number().int().min(0);
const RaidingFriendReadSchema = z.object({
  id: z.number().int().min(1),
  name: z.string().min(1).nullable().catch(null),
  slot: PlaceNumberSchema,
});
export type RaidingFriendRead = z.infer<typeof RaidingFriendReadSchema>;

export const FriendRaidsReadSchema = z
  .object({
    raiding: z.array(PlaceNumberSchema).catch([]),
    raidedBy: z.array(RaidingFriendReadSchema).catch([]),
  })
  .catch(NO_FRIEND_RAIDS);
export type FriendRaidsRead = z.infer<typeof FriendRaidsReadSchema>;
