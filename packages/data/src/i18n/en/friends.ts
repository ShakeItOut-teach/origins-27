import type { frFriends } from "../fr/friends";

export const enFriends = {
  "friends.raider.warning":
    "Between friends, always raiding one way is cheating. Leave them their revenge.",
  "friends.raided.title": "Raids between friends",
  "friends.raided.someone": "A friend",
  "friends.raided.text":
    "{name} keeps raiding you, always one way. Between friends, that is cheating, for both. To take no risk, stop being friends.",
  "friends.raided.open": "See their profile",
} as const satisfies Record<keyof typeof frFriends, string>;
