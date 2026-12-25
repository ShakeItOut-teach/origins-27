import { FRIENDS } from "@o27/data";
import { isCount, isRecord, unreadable } from "./db";

export interface FriendCount {
  readonly friends: number;
  readonly sameAddress: number;
  readonly tenth: boolean;
  readonly thirtieth: boolean;
  readonly tier: number;
}

export const COUNT_RULES = {
  p_palier: FRIENDS.countTier,
  p_payes: FRIENDS.paidPerSeason,
  p_coffres: FRIENDS.chestsPerFriend,
  p_dixieme: FRIENDS.bonusAt,
  p_bonus: FRIENDS.bonusChests,
};

export function readFriendCount(value: unknown): FriendCount | null {
  if (value === null || value === undefined) return null;
  if (!isRecord(value)) throw unreadable("compter_amis");
  const { amis: friends, meme_adresse: sameAddress, palier: tier } = value;
  const { dixieme: tenth, trentieme: thirtieth } = value;
  if (!isCount(friends) || !isCount(sameAddress)) throw unreadable("compter_amis");
  return {
    friends,
    sameAddress,
    tenth: tenth === true,
    thirtieth: thirtieth === true,
    tier: isCount(tier) ? tier : 0,
  };
}
