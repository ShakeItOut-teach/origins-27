import { createPlayer, summarizeAbsence } from "@o27/core";
import { FRIEND_ARRIVALS } from "@o27/data";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApi } from "./api";
import { FRIEND_KEY, keptFriend } from "./friendLink";
import { answersIn } from "./liveHooks.fixture";
import { createFriendsBook } from "./friendsBook";
import { createOrderQueue } from "./orderQueue";
import { NO_VISIT, heardVisit } from "./returnNews";
import { createPlayedLink } from "./playedLink";
import { createStore } from "./store";
import type { Remote } from "./store";

const START = 1_000_000;
const state = createPlayer(5, START, START);
const absence = summarizeAbsence(state, state);
const SESSION = { "o27.session.v1": JSON.stringify({ access: "A", refresh: "R" }) };

function shelf(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

function visitor(initial: Record<string, string>, answer: () => Response | Error) {
  const storage = shelf(initial);
  const calls: { readonly path: string; readonly body: unknown }[] = [];
  const fetchLike = ((input: string, init: RequestInit) => {
    calls.push({
      path: input.replace("https://serveur.test", ""),
      body: JSON.parse(init.body as string),
    });
    const reply = answer();
    return reply instanceof Error ? Promise.reject(reply) : Promise.resolve(reply);
  }) as typeof fetch;
  const played = createPlayedLink();
  const api = createApi({
    former: false,
    played,
    ...{ url: "https://serveur.test", key: "k", fetch: fetchLike, now: () => START, storage },
  });
  return { api, calls, storage, played };
}
const visited = (more: object = {}) =>
  new Response(JSON.stringify({ state, absence, created: true, ...more }));

describe("arriver par un lien d'ami (F-06, spécification 9.3)", () => {
  it.each(FRIEND_ARRIVALS)("né « %s » : le code part à côté d'info, puis s'oublie", async (one) => {
    const t = visitor({ ...SESSION, [FRIEND_KEY]: "K7PM2Q" }, () => visited({ friend: one }));
    const reply = await t.api.fetchState();
    expect(t.calls).toEqual([{ path: "/functions/v1/jeu/etat", body: { ami: "K7PM2Q" } }]);
    expect(reply.invited).toEqual({ code: "K7PM2Q", arrival: one });
    expect(keptFriend(t.storage)).toBeNull();
    await t.api.fetchState();
    expect(t.calls[1]?.body).toEqual({});
  });

  it("une partie déjà commencée s'ouvre telle quelle, avec la même session", async () => {
    const t = visitor({ ...SESSION, [FRIEND_KEY]: "K7PM2Q" }, () => visited({ created: false }));
    expect((await t.api.fetchState()).invited).toBeNull();
    expect(keptFriend(t.storage)).toBeNull();
    expect(t.storage.getItem("o27.session.v1")).toBe(SESSION["o27.session.v1"]);
    expect(t.calls.map(({ path }) => path)).toEqual(["/functions/v1/jeu/etat"]);
  });

  it("le lien reste à montrer à qui jouait déjà, jamais à qui vient de naître", async () => {
    for (const [more, code] of [
      [{ created: false }, "K7PM2Q"],
      [{ created: true }, null],
      [{ created: true, friend: "near" }, null],
      [{ created: undefined }, null],
    ] as const) {
      const t = visitor({ ...SESSION, [FRIEND_KEY]: "K7PM2Q" }, () => visited(more));
      expect(t.played.read()).toBeNull();
      await t.api.fetchState();
      expect(t.played.read()).toBe(code);
      t.played.set(null);
      await t.api.fetchState();
      expect(t.played.read()).toBeNull();
    }
  });

  it("une session perdue le reste : le lien n'en crée pas une autre", async () => {
    const t = visitor(
      { ...SESSION, [FRIEND_KEY]: "K7PM2Q" },
      () => new Response("", { status: 401 }),
    );
    await expect(t.api.fetchState()).rejects.toThrow("session perdue");
    await expect(t.api.fetchState()).rejects.toThrow("session perdue");
    expect(t.calls.some(({ path }) => path.includes("signup"))).toBe(false);
    expect(keptFriend(t.storage)).toBe("K7PM2Q");
  });

  it("une panne garde le code pour l'essai suivant ; sans lien, rien ne part", async () => {
    const t = visitor({ ...SESSION, [FRIEND_KEY]: "K7PM2Q" }, () => new Error("coupure"));
    await expect(t.api.fetchState()).rejects.toThrow("coupure");
    expect(keptFriend(t.storage)).toBe("K7PM2Q");
    const alone = visitor(SESSION, () => visited({ friend: "near" }));
    expect((await alone.api.fetchState()).invited).toBeNull();
    expect(alone.calls[0]?.body).toEqual({});
  });

  it("trop de comptes créés à cette adresse (ADR 0214) : le code attend, puis part à l'essai suivant", async () => {
    const replies = [
      new Response("", { status: 429 }),
      new Response(JSON.stringify({ access_token: "A", refresh_token: "R" })),
      visited({ friend: "near" }),
    ];
    const t = visitor({ [FRIEND_KEY]: "K7PM2Q" }, () => replies.shift() ?? new Error("de trop"));
    await expect(t.api.fetchState()).rejects.toThrow();
    expect(keptFriend(t.storage)).toBe("K7PM2Q");
    expect((await t.api.fetchState()).invited).toEqual({ code: "K7PM2Q", arrival: "near" });
    expect(t.calls.at(-1)?.body).toEqual({ ami: "K7PM2Q" });
  });

  it("un mot d'arrivée inconnu (serveur plus récent) : pas de bandeau, la partie s'ouvre", async () => {
    const t = visitor({ ...SESSION, [FRIEND_KEY]: "K7PM2Q" }, () => visited({ friend: "moon" }));
    expect((await t.api.fetchState()).invited).toBeNull();
  });

  it("l'invitation survit aux visites suivantes, qui n'en parlent plus", () => {
    const invited = { code: "K7PM2Q", arrival: "near" } as const;
    const first = heardVisit(NO_VISIT, { state, absence, invited }, true);
    expect(heardVisit(first, { state, absence, invited: null }, true).invited).toEqual(invited);
  });
});

describe("les coffres d'ami qui attendent", () => {
  it("la visite les annonce ; rien d'un serveur d'avant, ni d'une valeur abîmée (C-16)", async () => {
    for (const [more, count] of [
      [{ friendChests: 12 }, 12],
      [{}, 0],
      [{ friendChests: -1 }, 0],
      [{ friendChests: "2" }, 0],
    ] as const)
      expect((await visitor(SESSION, () => visited(more)).api.fetchState()).friendChests).toBe(
        count,
      );
  });

  let stop = (): void => undefined;
  afterEach(() => {
    stop();
  });

  function playing(sendOrder: Remote["sendOrder"]) {
    let chests: number | null = 2;
    const remote: Remote = {
      fetchState: () => Promise.resolve({ state, absence, friendChests: chests }),
      sendOrder,
    };
    const store = createStore({
      ...{ clock: () => START, storage: shelf(), newSeed: () => 1, remote },
    });
    stop = store.start();
    return { store, now: (count: number | null) => (chests = count) };
  }

  it("le point s'éteint à l'instant du toucher, avant la réponse (ADR 0177)", async () => {
    let answer: (reply: Awaited<ReturnType<Remote["sendOrder"]>>) => void = () => undefined;
    const sendOrder = vi.fn(
      () => new Promise<Awaited<ReturnType<Remote["sendOrder"]>>>((done) => (answer = done)),
    );
    const { store } = playing(sendOrder);
    await answersIn();
    expect(store.getFriendChests()).toBe(2);
    const taken = store.takeFriendChests();
    expect(store.getFriendChests()).toBe(0);
    expect(sendOrder).toHaveBeenCalledWith(expect.any(String), { type: "takeFriendChests" });
    const richer = { ...state, heroes: { ...state.heroes, chests: state.heroes.chests + 2 } };
    answer({ state: richer, refused: false });
    expect(await taken).toBe(true);
    expect(store.getState().heroes.chests).toBe(richer.heroes.chests);
  });

  it("refusé : faux, et la visite suivante redit ce qui attend", async () => {
    const { store } = playing(() => Promise.resolve({ state, refused: true }));
    await answersIn();
    expect(await store.takeFriendChests()).toBe(false);
    store.leave();
    store.back();
    await answersIn();
    expect(store.getFriendChests()).toBe(2);
  });

  it("une visite partie avant le toucher ne rallume pas le point", async () => {
    let late: (reply: Awaited<ReturnType<Remote["fetchState"]>>) => void = () => undefined;
    const remote: Remote = {
      fetchState: () => new Promise((done) => (late = done)),
      sendOrder: () => Promise.resolve({ state, refused: false }),
    };
    const store = createStore({
      ...{ clock: () => START, storage: shelf(), newSeed: () => 1, remote },
    });
    stop = store.start();
    await store.takeFriendChests();
    late({ state, absence, friendChests: 2 });
    await answersIn();
    expect(store.getFriendChests()).toBe(0);
  });

  it("une visite partie après le toucher, servie avant l'ordre, ne rallume pas le point", async () => {
    let answer: (reply: Awaited<ReturnType<Remote["sendOrder"]>>) => void = () => undefined;
    const { store } = playing(() => new Promise((done) => (answer = done)));
    await answersIn();
    const taken = store.takeFriendChests();
    store.leave();
    store.back();
    await answersIn();
    expect(store.getFriendChests()).toBe(0);
    answer({ state, refused: false });
    expect(await taken).toBe(true);
    expect(store.getFriendChests()).toBe(0);
  });

  it("une visite partie pendant la prise, reçue après l'accord, ne rallume pas le point", async () => {
    let answer: (reply: Awaited<ReturnType<Remote["sendOrder"]>>) => void = () => undefined;
    let late: (reply: Awaited<ReturnType<Remote["fetchState"]>>) => void = () => undefined;
    const store = createStore({
      ...{ clock: () => START, storage: shelf(), newSeed: () => 1 },
      remote: {
        fetchState: () => new Promise((done) => (late = done)),
        sendOrder: () => new Promise((done) => (answer = done)),
      },
    });
    stop = store.start();
    late({ state, absence, friendChests: 2 });
    await answersIn();
    const taken = store.takeFriendChests();
    store.leave();
    store.back();
    answer({ state, refused: false });
    expect(await taken).toBe(true);
    late({ state, absence, friendChests: 2 });
    await answersIn();
    expect(store.getFriendChests()).toBe(0);
  });

  it("la page Amis lue sans coffre éteint le point de l'icône et de l'onglet", async () => {
    const { store } = playing(() => Promise.resolve({ state, refused: false }));
    await answersIn();
    expect(store.getFriendChests()).toBe(2);
    let chests = 0;
    const page = () => ({ code: "K7PM2Q", counted: 0, paid: 0, chests, friends: [], news: [] });
    let hold: Promise<unknown> = Promise.resolve();
    const ask = async () => {
      const body = JSON.stringify(page());
      await hold;
      return new Response(body);
    };
    const book = createFriendsBook(ask, () => 0, store);
    await book.open();
    expect(store.getFriendChests()).toBe(0);
    chests = 3;
    await book.open();
    expect(store.getFriendChests()).toBe(3);
    let free = (): void => undefined;
    hold = new Promise<void>((done) => (free = done));
    const late = book.open();
    await store.takeFriendChests();
    free();
    await late;
    expect(store.getFriendChests()).toBe(0);
  });

  it("`null` : l'appareil garde le compte connu, 2 reste 2", async () => {
    const { store, now } = playing(() => Promise.resolve({ state, refused: false }));
    await answersIn();
    now(null);
    store.leave();
    store.back();
    await answersIn();
    expect(store.getFriendChests()).toBe(2);
    const read = await visitor(SESSION, () => visited({ friendChests: null })).api.fetchState();
    expect(read.friendChests).toBeNull();
  });

  it("l'envoi raté se dit, puis l'attente finit avec la réponse", async () => {
    vi.useFakeTimers();
    try {
      let sent = 0;
      const { store } = playing(() => {
        sent += 1;
        return sent === 1
          ? Promise.reject(new Error("coupure"))
          : Promise.resolve({ state, refused: false });
      });
      await vi.advanceTimersByTimeAsync(0);
      const told: string[] = [];
      store.subscribe(() => told.push(store.getFriendTaking()));
      expect(store.getFriendTaking()).toBe("none");
      const taken = store.takeFriendChests();
      expect(store.getFriendTaking()).toBe("sent");
      await vi.advanceTimersByTimeAsync(0);
      expect(store.getFriendTaking()).toBe("unanswered");
      expect(told).toContain("unanswered");
      await vi.advanceTimersByTimeAsync(3_000);
      expect(await taken).toBe(true);
      expect(store.getFriendTaking()).toBe("none");
      expect(sent).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("sans serveur, rien à prendre", async () => {
    const store = createStore({
      ...{ clock: () => START, storage: shelf(), newSeed: () => 1 },
    });
    expect(store.getFriendChests()).toBe(0);
    expect(await store.takeFriendChests()).toBe(false);
  });

  it("après une panne, le même ordre repart, une seule réponse est rendue", async () => {
    vi.useFakeTimers();
    try {
      const ids: string[] = [];
      const queue = createOrderQueue({
        newId: () => `ordre-${String(ids.length)}`,
        adopt: () => undefined,
        lost: () => undefined,
        send: (id) => {
          ids.push(id);
          return ids.length === 1
            ? Promise.reject(new Error("coupure"))
            : Promise.resolve({ state, refused: false });
        },
      });
      const answered = queue.ask({ type: "takeFriendChests" });
      await vi.advanceTimersByTimeAsync(3_000);
      expect(await answered).toBe(true);
      expect(ids).toEqual(["ordre-0", "ordre-0"]);
    } finally {
      vi.useRealTimers();
    }
  });
});
