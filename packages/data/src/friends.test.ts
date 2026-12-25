import { describe, expect, it } from "vitest";
import {
  FRIENDS,
  FRIEND_ARRIVALS,
  FRIEND_ARRIVAL_GESTURES,
  FriendCodeSchema,
  FriendRulesSchema,
  GESTURES,
} from "./index";

describe("les amis : réglages et code", () => {
  it("trente amis au plus, un coffre pour qui arrive par un lien", () => {
    expect(FRIENDS).toEqual({ maxFriends: 30, inviteeChests: 1 });
    expect(FriendRulesSchema.safeParse({ ...FRIENDS, maxFriends: 0 }).success).toBe(false);
    expect(FriendRulesSchema.safeParse({ ...FRIENDS, autre: 1 }).success).toBe(false);
  });

  it("un code a six signes, sans 0, O, 1, I ni L", () => {
    expect(FriendCodeSchema.safeParse("ABC234").success).toBe(true);
    const wrong = ["ABC23", "ABC2345", "abc234", "ABC230", "ABCO23", "ABC123", "ABCI23", "ABCL23"];
    for (const code of [...wrong, "ABC234\n", 123456, null]) {
      expect(FriendCodeSchema.safeParse(code).success, String(code)).toBe(false);
    }
  });

  it("chaque arrivée a sa mesure, que l'appareil ne peut pas envoyer", () => {
    const names = FRIEND_ARRIVALS.map((arrival) => FRIEND_ARRIVAL_GESTURES[arrival]);
    expect(new Set(names).size).toBe(FRIEND_ARRIVALS.length);
    for (const name of names) {
      expect(name).toMatch(/^[a-zA-Z]{1,24}$/);
      expect(GESTURES).not.toContain(name);
    }
  });
});
