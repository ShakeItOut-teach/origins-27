import { describe, expect, it } from "vitest";
import {
  FRIENDS,
  FRIEND_ARRIVALS,
  FRIEND_ARRIVAL_GESTURES,
  FRIEND_CHEST_GESTURES,
  FRIEND_RAIDED_GESTURE,
  FRIEND_CODE_LENGTH,
  FRIEND_CODE_SIGNS,
  FriendCodeSchema,
  FriendRulesSchema,
  GESTURES,
  elementTier,
} from "./index";

describe("les amis : réglages et code", () => {
  it("trente amis au plus, un coffre pour qui arrive par un lien, trente jours de nouvelles", () => {
    expect(FRIENDS).toMatchObject({
      maxFriends: 30,
      inviteeChests: 1,
      newsKeepDays: 30,
      newsShown: 50,
    });
    expect(FriendRulesSchema.safeParse({ ...FRIENDS, maxFriends: 0 }).success).toBe(false);
    expect(FriendRulesSchema.safeParse({ ...FRIENDS, autre: 1 }).success).toBe(false);
  });

  it("un ami compté au palier 4 donne un coffre, trente payés par saison, dix de plus au dixième", () => {
    expect(FRIENDS).toMatchObject({
      countTier: 4,
      chestsPerFriend: 1,
      paidPerSeason: 30,
      bonusAt: 10,
      bonusChests: 10,
      pendingInvitations: 300,
    });
    expect(FRIENDS.countTier).toBe(elementTier("friends"));
  });

  it("un code a six signes, sans 0, O, 1, I ni L", () => {
    expect(FriendCodeSchema.safeParse("ABC234").success).toBe(true);
    const wrong = ["ABC23", "ABC2345", "abc234", "ABC230", "ABCO23", "ABC123", "ABCI23", "ABCL23"];
    for (const code of [...wrong, "ABC234\n", 123456, null]) {
      expect(FriendCodeSchema.safeParse(code).success, String(code)).toBe(false);
    }
  });

  it("les signes tirés sont exactement ceux qu'un code accepte", () => {
    const signs = Array.from("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz");
    const accepted = signs.filter(
      (sign) => FriendCodeSchema.safeParse(sign.repeat(FRIEND_CODE_LENGTH)).success,
    );
    expect(Array.from(FRIEND_CODE_SIGNS).sort()).toEqual(accepted.sort());
    expect(accepted).toHaveLength(31);
  });

  it("chaque arrivée, chaque coffre et l'ami pillé prévenu ont leur mesure, que l'appareil ne peut pas envoyer", () => {
    const arrivals = FRIEND_ARRIVALS.map((arrival) => FRIEND_ARRIVAL_GESTURES[arrival]);
    const names = [...arrivals, ...FRIEND_CHEST_GESTURES, FRIEND_RAIDED_GESTURE];
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) {
      expect(name).toMatch(/^[a-zA-Z]{1,24}$/);
      expect(GESTURES).not.toContain(name);
    }
  });
});
