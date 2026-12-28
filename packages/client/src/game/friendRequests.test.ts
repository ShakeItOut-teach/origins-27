import { createPlayer, summarizeAbsence } from "@o27/core";
import type { FriendsRequest } from "@o27/data";
import { afterEach, describe, expect, it } from "vitest";
import { createApi } from "./api";
import { createFriendsBook } from "./friendsBook";
import { answersIn } from "./liveHooks.fixture";
import { createStore } from "./store";
import type { Remote } from "./store";

const START = 1_000_000;
const state = createPlayer(5, START, START);
const absence = summarizeAbsence(state, state);
const shelf = () => ({ getItem: () => null, setItem: () => undefined });
const at = (...slots: number[]) => slots.map((slot) => ({ name: "Kraken", portrait: {}, slot }));

let stop = (): void => undefined;
afterEach(() => {
  stop();
});

function playing(first: number | null | undefined) {
  let count = first;
  let friendChests = 0;
  let hold: Promise<void> = Promise.resolve();
  const remote: Remote = {
    fetchState: async () => {
      const told = count === undefined ? {} : { friendRequests: count };
      await hold;
      return { state, absence, friendChests, ...told };
    },
    sendOrder: () => Promise.resolve({ state, refused: false }),
  };
  const store = createStore({
    ...{ clock: () => START, storage: shelf(), newSeed: () => 1, remote },
  });
  stop = store.start();
  let requests: readonly object[] | null = [];
  let word = {};
  let chests = 0;
  let asked = 0;
  const ask = (request: FriendsRequest) => {
    asked += 1;
    const page = { code: "K7PM2Q", counted: 0, chests, friends: [], news: [], sent: [] };
    const asks = "demander" in request || "repondre" in request;
    return Promise.resolve(Response.json(asks ? word : { ...page, requests }));
  };
  const book = createFriendsBook(ask, () => START, store);
  return {
    store,
    book,
    asked: () => asked,
    gives: (next: number) => (friendChests = chests = next),
    says: (next: number | null | undefined) => (count = next),
    lists: (next: readonly object[] | null) => (requests = next),
    answers: (next: object) => (word = next),
    late: () => {
      let free = (): void => undefined;
      hold = new Promise((done) => (free = done));
      return () => {
        free();
        hold = Promise.resolve();
      };
    },
    visit: async () => {
      store.leave();
      store.back();
      await answersIn();
    },
  };
}

describe("les demandes d'ami qui attendent (ADR 0225)", () => {
  it("la visite les compte ; absentes, aucune ; `null`, on garde le compte connu", async () => {
    const t = playing(2);
    await answersIn();
    expect(t.store.getFriendRequests()).toBe(2);
    t.says(null);
    await t.visit();
    expect(t.store.getFriendRequests()).toBe(2);
    t.says(undefined);
    await t.visit();
    expect(t.store.getFriendRequests()).toBe(0);
  });

  it.each([
    [{ friendRequests: 3 }, 3],
    [{ friendRequests: null }, null],
    [{}, 0],
    [{ friendRequests: "3" }, 0],
    [{ friendRequests: -1 }, 0],
  ])("lue de la réponse du serveur : %j vaut %s (C-16)", async (more, count) => {
    const session = JSON.stringify({ access: "A", refresh: "R" });
    const api = createApi({
      former: false,
      ...{ url: "https://serveur.test", key: "k", now: () => START },
      fetch: () => Promise.resolve(Response.json({ state, absence, created: false, ...more })),
      storage: { ...shelf(), getItem: (key) => (key === "o27.session.v1" ? session : null) },
    });
    expect((await api.fetchState()).friendRequests).toBe(count);
  });

  it("une demande touchée ne compte plus, à l'instant, et une visite ne la rallume pas", async () => {
    const t = playing(2);
    await answersIn();
    t.lists(at(12, 40));
    await t.book.open();
    let told = 0;
    t.store.subscribe(() => told++);
    t.store.friendRequestSeen(12);
    expect(told).toBe(1);
    expect(t.store.getFriendRequests()).toBe(1);
    expect([...t.store.getSeenRequests()]).toEqual([12]);
    t.store.friendRequestSeen(12);
    expect(told).toBe(1);
    await t.visit();
    expect(t.store.getFriendRequests()).toBe(1);
  });

  it("la page lue corrige le compte ; une liste inconnue n'y touche pas", async () => {
    const t = playing(3);
    await answersIn();
    t.lists(at(12));
    await t.book.open();
    expect(t.store.getFriendRequests()).toBe(1);
    t.lists(null);
    await t.book.open();
    expect(t.store.getFriendRequests()).toBe(1);
  });

  it("une visite annonce une demande de plus : la page récente se relit à l'ouverture", async () => {
    const t = playing(1);
    await answersIn();
    t.lists(at(12));
    await t.book.open();
    t.store.friendRequestSeen(12);
    await t.visit();
    t.book.visit();
    expect(t.asked()).toBe(1);
    t.says(2);
    t.lists(at(12, 40));
    await t.visit();
    t.book.visit();
    expect(t.book.read()).toEqual({ status: "waiting" });
    await answersIn();
    expect(t.book.read()).toMatchObject({ page: { requests: [{ slot: 12 }, { slot: 40 }] } });
    t.book.visit();
    expect(t.asked()).toBe(2);
  });

  it("une visite annonce un coffre de plus : la page récente se relit à l'ouverture", async () => {
    const t = playing(0);
    await answersIn();
    await t.book.open();
    t.gives(1);
    await t.visit();
    t.book.visit();
    expect(t.book.read()).toEqual({ status: "waiting" });
    await answersIn();
    expect(t.book.read()).toMatchObject({ page: { chests: 1 } });
    t.book.visit();
    expect(t.asked()).toBe(2);
  });

  it("une demande nouvelle après une réponse rallume le point", async () => {
    const t = playing(1);
    await answersIn();
    t.lists(at(12));
    await t.book.open();
    t.store.friendRequestSeen(12);
    t.answers({ answered: "refused" });
    t.lists(null);
    await t.book.answer(12, false);
    expect(t.store.getFriendRequests()).toBe(0);
    await t.visit();
    expect(t.store.getFriendRequests()).toBe(1);
  });

  it("une visite partie avant la réponse, reçue après, ne rallume pas le point", async () => {
    const t = playing(1);
    await answersIn();
    t.lists(at(12));
    await t.book.open();
    const free = t.late();
    t.store.leave();
    t.store.back();
    t.answers({ answered: "friend" });
    t.lists([]);
    await t.book.answer(12, true);
    free();
    await answersIn();
    expect(t.store.getFriendRequests()).toBe(0);
  });
});
