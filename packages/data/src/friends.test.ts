import { describe, expect, it } from "vitest";
import {
  FRIENDS,
  FRIEND_ARRIVALS,
  FRIEND_ARRIVAL_GESTURES,
  FRIEND_ASK_GESTURES,
  FRIEND_CHEST_GESTURES,
  FRIEND_LINK_GESTURES,
  FRIEND_RAIDED_GESTURE,
  FRIEND_CODE_LENGTH,
  FRIEND_CODE_SIGNS,
  FriendCodeSchema,
  FriendRaidsReadSchema,
  FriendRulesSchema,
  FriendsRequestSchema,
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

  it("dix demandes au plus en sept jours, et cinquante reçues montrées à la fois", () => {
    expect(FRIENDS).toMatchObject({ asksPerWindow: 10, askDays: 7, asksShown: 50 });
  });

  it.each([
    [{ demander: 0 }],
    [{ demander: 509 }],
    [{ repondre: 0, accepte: true }],
    [{ repondre: 509, accepte: false }],
  ])("une demande ou une réponse vise une place de l'océan : %j", (request) => {
    expect(FriendsRequestSchema.parse(request)).toEqual(request);
  });

  it.each([
    [{ demander: 510 }],
    [{ demander: -1 }],
    [{ demander: 1.5 }],
    [{ demander: "3" }],
    [{ demander: null }],
    [{ demander: 3, accepte: true }],
    [{ demander: 3, texte: "Bonjour" }],
    [{ repondre: 3 }],
    [{ accepte: true }],
    [{ repondre: 510, accepte: true }],
    [{ repondre: 3, accepte: "true" }],
    [{ repondre: 3, accepte: 1 }],
    [{ repondre: 3, accepte: true, demander: 3 }],
  ])("une demande abîmée est refusée : %j", (request) => {
    expect(FriendsRequestSchema.safeParse(request).success).toBe(false);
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

  it("chaque arrivée, chaque coffre, chaque lien, chaque demande et l'ami pillé prévenu ont leur mesure, que l'appareil ne peut pas envoyer", () => {
    const arrivals = FRIEND_ARRIVALS.map((arrival) => FRIEND_ARRIVAL_GESTURES[arrival]);
    const counted = [
      ...FRIEND_CHEST_GESTURES,
      ...FRIEND_LINK_GESTURES,
      ...FRIEND_ASK_GESTURES,
      FRIEND_RAIDED_GESTURE,
    ];
    const names = [...arrivals, ...counted];
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) {
      expect(name).toMatch(/^[a-zA-Z]{1,24}$/);
      expect(GESTURES).not.toContain(name);
    }
  });
});

describe("les pillages entre amis, relus par le site (R-142g, C-16)", () => {
  const friend = { id: 4, name: "Vorticella", slot: 7 };
  const none = { raiding: [], raidedBy: [] };

  it("les places à prévenir et l'ami qui pille, avec ou sans nom, sans un champ de plus", () => {
    const sent = { raiding: [0, 12], raidedBy: [friend, { id: 9, name: null, slot: 8 }] };
    expect(FriendRaidsReadSchema.parse(sent)).toEqual(sent);
    const newer = { ...sent, plus: 1, raidedBy: [{ ...friend, plus: 1 }] };
    expect(FriendRaidsReadSchema.parse(newer)).toEqual({ raiding: [0, 12], raidedBy: [friend] });
  });

  it.each([[undefined], [null], ["tordu"], [[]], [3], [{}], [{ raiding: ["12"], raidedBy: [{}] }]])(
    "absent, inconnu ou abîmé : rien (%j)",
    (sent) => {
      expect(FriendRaidsReadSchema.parse(sent)).toEqual(none);
    },
  );

  it("une moitié abîmée laisse l'autre, et un nom abîmé n'est qu'un nom absent", () => {
    expect(FriendRaidsReadSchema.parse({ raiding: -1, raidedBy: [friend] })).toEqual({
      raiding: [],
      raidedBy: [friend],
    });
    for (const name of [undefined, "", 3]) {
      const read = FriendRaidsReadSchema.parse({ raiding: [1], raidedBy: [{ ...friend, name }] });
      expect(read).toEqual({ raiding: [1], raidedBy: [{ ...friend, name: null }] });
    }
  });
});
