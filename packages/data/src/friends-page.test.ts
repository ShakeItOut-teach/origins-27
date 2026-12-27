import { describe, expect, it } from "vitest";
import {
  FriendHostReadSchema,
  FriendsPageReadSchema,
  enFriendsPage,
  frFriendsPage,
} from "./friends-page";

const FRIEND = { id: 4, name: "Vorticella", portrait: { figure: "cell" }, hue: 210, counted: true };
const PAGE = {
  code: "K7PM2Q",
  counted: 1,
  paid: 1,
  chests: 1,
  friends: [FRIEND],
  news: [{ id: 9, kind: "counted", name: "Vorticella", seen: false }],
  requests: [{ name: "Kraken", portrait: { figure: "cell" }, hue: 12, slot: 500, zone: 1 }],
  sent: [12, 40],
};

describe("la page des amis, lue par l'appareil", () => {
  it("lit la page telle que le serveur l'écrit", () => {
    expect(FriendsPageReadSchema.parse({ status: "done", ...PAGE })).toEqual(PAGE);
  });

  it("un ami illisible est laissé de côté, les autres restent", () => {
    const friends = [{ ...FRIEND, id: "4" }, null, FRIEND];
    expect(FriendsPageReadSchema.parse({ ...PAGE, friends }).friends).toEqual([FRIEND]);
  });

  it("une teinte, une place ou une zone abîmée manque, l'ami reste", () => {
    const friends = [{ ...FRIEND, hue: 360, slot: -1, zone: "2" }];
    const [read] = FriendsPageReadSchema.parse({ ...PAGE, friends }).friends;
    expect(read).toMatchObject({ id: 4, name: "Vorticella" });
    expect([read?.hue, read?.slot, read?.zone]).toEqual([undefined, undefined, undefined]);
  });

  it("une demande acceptée se lit, avec le nom de l'ami, dans les deux langues", () => {
    const news = [{ id: 11, kind: "befriended", name: "Kraken", seen: false }];
    expect(FriendsPageReadSchema.parse({ ...PAGE, news }).news).toEqual(news);
    expect(frFriendsPage["friends.news.befriended"]).toBe("{name} est votre ami.");
    expect(enFriendsPage["friends.news.befriended"]).toBe("{name} is now your friend.");
  });

  it.each([
    ["la base n'a pas répondu", { requests: null, sent: null }],
    ["un serveur d'avant n'en parle pas", { requests: undefined, sent: undefined }],
    ["une valeur abîmée", { requests: 3, sent: ["12"] }],
  ])("les demandes, %s : on ne sait pas, et la page reste", (_, unknown) => {
    const read = FriendsPageReadSchema.parse({ ...PAGE, ...unknown });
    expect([read.requests, read.sent]).toEqual([null, null]);
    expect(read.friends).toEqual([FRIEND]);
  });

  it("aucune demande se lit « aucune » ; une demande sans place est laissée de côté", () => {
    const none = FriendsPageReadSchema.parse({ ...PAGE, requests: [], sent: [] });
    expect([none.requests, none.sent]).toEqual([[], []]);
    const [first] = PAGE.requests;
    const requests = [
      { ...first, slot: undefined },
      { ...first, zone: "2" },
    ];
    const read = FriendsPageReadSchema.parse({ ...PAGE, requests }).requests;
    expect(read?.map(({ slot, zone }) => [slot, zone])).toEqual([[500, undefined]]);
  });

  it("une nouvelle d'une sorte inconnue n'est pas montrée", () => {
    const news = [{ id: 10, kind: "asked", name: null, seen: false }, ...PAGE.news];
    expect(FriendsPageReadSchema.parse({ ...PAGE, news }).news.map(({ id }) => id)).toEqual([9]);
  });

  it.each([
    ["sans code", { code: null }],
    ["un code trop court", { code: "K7PM2" }],
    ["un compte négatif", { counted: -1 }],
    ["des coffres illisibles", { chests: "2" }],
    ["pas de liste", { friends: null }],
  ])("%s : la page est refusée en entier", (_, wrong) => {
    expect(FriendsPageReadSchema.safeParse({ ...PAGE, ...wrong }).success).toBe(false);
  });

  it("celui qui invite : son visage, ou personne", () => {
    const host = { name: "Kraken", portrait: {}, hue: 12 };
    expect(FriendHostReadSchema.parse({ status: "done", host })).toEqual({ host });
    expect(FriendHostReadSchema.parse({ status: "done", host: null })).toEqual({ host: null });
    expect(FriendHostReadSchema.safeParse({ status: "done" }).success).toBe(false);
  });

  it("celui qui invite, pour qui joue déjà : sa place, ou un autre océan ; illisible, son visage reste", () => {
    const host = { name: "Kraken", portrait: {}, hue: 12 };
    const read = (where: object): unknown =>
      FriendHostReadSchema.parse({ host: { ...host, ...where } }).host;
    expect(read({ slot: 0 })).toEqual({ ...host, slot: 0 });
    expect(read({ slot: null })).toStrictEqual({ ...host, slot: null });
    expect(read({})).toStrictEqual(host);
    expect(read({ otherOcean: true })).toEqual({ ...host, otherOcean: true });
    expect(read({ slot: "7", otherOcean: false, zone: 2 })).toEqual(host);
  });

  it("les textes disent les mêmes trous dans les deux langues", () => {
    const holes = (text: string): string[] => [...text.matchAll(/\{\w+\}/g)].map(String).sort();
    for (const [key, text] of Object.entries(frFriendsPage))
      expect(holes(enFriendsPage[key as keyof typeof enFriendsPage]), key).toEqual(holes(text));
  });

  it("aucun texte de la page Amis ne dit « palier »", () => {
    for (const text of [...Object.values(frFriendsPage), ...Object.values(enFriendsPage)])
      expect(text).not.toMatch(/palier|tier/i);
  });
});
