import { FRIENDS } from "@o27/data";
import type { FriendRead, FriendsPageRead } from "@o27/data/friends-page";
import { describe, expect, it } from "vitest";
import { friendPlaces } from "./friendPlaces";

const friend = (id: number, counted?: boolean): FriendRead => ({
  id,
  name: `Ami ${String(id)}`,
  portrait: {},
  ...(counted === undefined ? {} : { counted }),
});
const page = (parts: Partial<FriendsPageRead>): FriendsPageRead => ({
  code: "K7PM2Q",
  counted: 0,
  paid: 0,
  chests: 0,
  friends: [],
  news: [],
  requests: [],
  sent: [],
  ...parts,
});
const come = (count: number, from = 1): FriendRead[] =>
  Array.from({ length: count }, (_, index) => friend(from + index, true));
const shown = (parts: Partial<FriendsPageRead>): string => {
  const { done, of, places } = friendPlaces(page(parts));
  expect(places).toHaveLength(10);
  const signs = places.map((place) => {
    if (place.kind === "take") return `T${String(place.count)}`;
    if (place.kind === "friend") return `A${String(place.friend.id)}`;
    if (place.kind === "waiting") return `w${String(place.friend.id)}`;
    return { held: "o", empty: ".", bonus: "+" }[place.kind];
  });
  return `${String(done)}/${String(of)} ${signs.join(" ")}`;
};

describe("les dix places, puis trente (planche B)", () => {
  it("au début : neuf places vides, le gros coffre au bout", () => {
    expect(shown({})).toBe("0/10 . . . . . . . . . +");
  });

  it("trois amis : un déjà compté, un coffre à prendre, un pas encore compté", () => {
    const friends = [friend(3, false), friend(1, true), friend(2, true)];
    expect(shown({ counted: 2, paid: 2, chests: 1, friends })).toBe("2/10 A1 T1 w3 . . . . . . +");
  });

  it("celui qui vous a invité n'est jamais sur une place", () => {
    expect(shown({ friends: [friend(1)] })).toBe("0/10 . . . . . . . . . +");
  });

  it("deux coffres à prendre : un seul bouton, sur la dernière place gagnée", () => {
    expect(shown({ counted: 3, paid: 3, chests: 3, friends: come(3) })).toBe(
      "3/10 A1 A2 T3 . . . . . . +",
    );
  });

  it("un ami qui n'en est plus un laisse sa place gagnée", () => {
    expect(shown({ counted: 3, paid: 3, friends: come(1, 7) })).toBe("3/10 o o A7 . . . . . . +");
  });

  it("à neuf, un ami pas encore compté ne cache pas le gros coffre", () => {
    const friends = [...come(9), friend(10, false)];
    expect(shown({ counted: 9, paid: 9, friends })).toBe("9/10 A1 A2 A3 A4 A5 A6 A7 A8 A9 +");
  });

  it("au dixième : son coffre et les dix du bonus, sur la dernière place", () => {
    const all = { counted: 10, paid: 10, friends: come(10) };
    expect(shown({ ...all, chests: 11 })).toBe("10/10 A1 A2 A3 A4 A5 A6 A7 A8 A9 T11");
    expect(shown(all)).toBe("10/30 . . . . . . . . . .");
  });

  it("après dix : la dizaine en cours, jusqu'à trente", () => {
    const at = (count: number, chests = 0): string =>
      shown({ counted: count, paid: count, chests, friends: come(count) });
    expect(at(12)).toBe("12/30 A11 A12 . . . . . . . .");
    expect(at(20, 1)).toBe("20/30 A11 A12 A13 A14 A15 A16 A17 A18 A19 T1");
    expect(at(20)).toBe("20/30 . . . . . . . . . .");
    expect(at(30)).toBe("30/30 A21 A22 A23 A24 A25 A26 A27 A28 A29 A30");
  });

  it("au-delà de trente dans la saison, le compte s'arrête à trente", () => {
    expect(shown({ counted: 34, paid: 30, friends: come(30, 5) })).toMatch(/^30\/30 A25 /);
  });

  it("une saison neuve repart de zéro, sans le bonus déjà gagné", () => {
    expect(shown({ counted: 12, paid: 0, friends: come(12) })).toBe("0/30 . . . . . . . . . .");
  });

  it("une saison neuve montre l'ami qui a compté cette saison, pas le dernier invité", () => {
    const before = come(12, 2).map((one) => ({ ...one, thisSeason: false }));
    const late = { ...friend(1, true), thisSeason: true };
    const season = { counted: 13, paid: 1 };
    expect(shown({ ...season, friends: [late, ...before] })).toBe("1/30 A1 . . . . . . . . .");
    expect(shown({ ...season, friends: before })).toBe("1/30 o . . . . . . . . .");
    expect(shown({ counted: 3, paid: 1, friends: before.slice(0, 3) })).toBe(
      "3/10 A2 A3 A4 . . . . . . +",
    );
  });

  it("un coffre de la saison d'avant reste à prendre, même sans place gagnée", () => {
    expect(shown({ counted: 12, paid: 0, chests: 2, friends: come(12) })).toBe(
      "0/30 T2 . . . . . . . . .",
    );
  });

  it("les nombres sont ceux des règles", () => {
    expect([FRIENDS.bonusAt, FRIENDS.paidPerSeason]).toEqual([10, 30]);
  });
});
