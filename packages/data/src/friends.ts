import { z } from "zod/mini";

export const FRIEND_CODE_SIGNS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const FRIEND_CODE_LENGTH = 6;
export const FriendCodeSchema = z
  .string()
  .check(z.regex(new RegExp(`^[${FRIEND_CODE_SIGNS}]{${String(FRIEND_CODE_LENGTH)}}$`)));

export const FriendRulesSchema = z.strictObject({
  maxFriends: z.int().check(z.positive(), z.lte(100)),
  inviteeChests: z.int().check(z.positive(), z.lte(10)),
  newsKeepDays: z.int().check(z.positive(), z.lte(400)),
  newsShown: z.int().check(z.positive(), z.lte(100)),
  countTier: z.int().check(z.positive(), z.lte(20)),
  chestsPerFriend: z.int().check(z.positive(), z.lte(10)),
  paidPerSeason: z.int().check(z.positive(), z.lte(100)),
  bonusAt: z.int().check(z.positive(), z.lte(100)),
  bonusChests: z.int().check(z.positive(), z.lte(100)),
  pendingInvitations: z.int().check(z.positive(), z.lte(1000)),
  asksPerWindow: z.int().check(z.positive(), z.lte(1000)),
  askDays: z.int().check(z.positive(), z.lte(90)),
  asksShown: z.int().check(z.positive(), z.lte(100)),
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
  asksPerWindow: 10,
  askDays: 7,
  asksShown: 50,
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

export const FRIEND_ASK_GESTURES = [
  "friendAskSent",
  "friendAskAccepted",
  "friendAskRefused",
] as const;
export type FriendAskGesture = (typeof FRIEND_ASK_GESTURES)[number];

export const FRIEND_SCREEN_GESTURES = [
  "friendsOpen",
  "friendLinkCopied",
  "friendLinkShared",
  "friendQrOpen",
  "friendListOpen",
  "friendSheet",
  "friendRequestSheet",
  "friendLinkSheet",
  "friendLinkOtherOcean",
  "friendRaidedSheet",
  "legendFriends",
] as const;

export const FRIEND_RAIDED_GESTURE = "friendRaidedWarned";

const WaitingReadSchema = z.catch(z.int().check(z.gte(0)), 0);
export const FriendChestsReadSchema = WaitingReadSchema;
export const FriendRequestsReadSchema = WaitingReadSchema;

const NO_FRIEND_RAIDS = { raiding: [], raidedBy: [] };
const PlaceNumberSchema = z.int().check(z.gte(0));
const RaidingFriendReadSchema = z.object({
  id: z.int().check(z.gte(1)),
  name: z.catch(z.nullable(z.string().check(z.minLength(1))), null),
  slot: PlaceNumberSchema,
});
export type RaidingFriendRead = z.infer<typeof RaidingFriendReadSchema>;

export const FriendRaidsReadSchema = z.catch(
  z.object({
    raiding: z.catch(z.array(PlaceNumberSchema), []),
    raidedBy: z.catch(z.array(RaidingFriendReadSchema), []),
  }),
  NO_FRIEND_RAIDS,
);
export type FriendRaidsRead = z.infer<typeof FriendRaidsReadSchema>;
