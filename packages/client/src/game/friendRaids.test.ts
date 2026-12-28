import { createPlayer, summarizeAbsence } from "@o27/core";
import type { FriendRaidsRead } from "@o27/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApi } from "./api";
import { countGesturesOn, pendingGestures } from "./gestures";
import { answersIn } from "./liveHooks.fixture";
import { NO_VISIT, heardVisit, raiderClosed } from "./returnNews";
import type { Visits } from "./returnNews";
import { createStore } from "./store";
import type { Remote } from "./store";
import { stopWhenTooOld } from "./tooOld";

const START = 1_000_000;
const state = createPlayer(5, START, START);
const absence = summarizeAbsence(state, state);
const ala = { id: 4, name: "Ala", slot: 7 };
const bo = { id: 9, name: null, slot: 8 };
const both: FriendRaidsRead = { raiding: [12], raidedBy: [ala, bo] };

function shelf(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
    removeItem: (key: string) => {
      items.delete(key);
    },
  };
}

describe("les pillages entre amis, joints à la visite (R-142g, C-16)", () => {
  const visit = (
    known: Visits,
    friendRaids: FriendRaidsRead | null | undefined,
    tell: boolean,
  ): Visits =>
    heardVisit(known, { state, absence, ...(friendRaids !== undefined && { friendRaids }) }, tell);

  it("les places suivent chaque visite ; la fenêtre, seulement une visite qui raconte", () => {
    const followed = visit(NO_VISIT, both, false);
    expect(followed).toMatchObject({ raiding: [12], raiders: [] });
    const told = visit(followed, both, true);
    expect(told).toMatchObject({ raiding: [12], raiders: [ala, bo] });
    expect(visit(told, undefined, false)).toMatchObject({ raiding: [], raiders: [ala, bo] });
    expect(visit(told, undefined, true)).toMatchObject({ raiding: [], raiders: [] });
  });

  it("une fenêtre fermée ne revient qu'à la visite suivante, si le serveur la renvoie", () => {
    const closed = raiderClosed(visit(NO_VISIT, both, true), 4);
    expect(closed.raiders).toEqual([bo]);
    expect(visit(closed, both, false).raiders).toEqual([bo]);
    expect(visit(closed, { raiding: [], raidedBy: [bo] }, true).raiders).toEqual([bo]);
    expect(visit(closed, both, true).raiders).toEqual([bo, ala]);
  });

  it("une panne de la base garde l'avertissement déjà connu", () => {
    const told = visit(NO_VISIT, both, true);
    for (const tell of [true, false])
      expect(visit(told, null, tell)).toMatchObject({ raiding: [12], raiders: [ala, bo] });
    expect(visit(raiderClosed(told, 4), null, true).raiders).toEqual([bo]);
    expect(visit(told, undefined, true)).toMatchObject({ raiding: [], raiders: [] });
  });
});

describe("l'appel au serveur", () => {
  const api = (answer: (path: string) => Response | Error) => {
    const calls: { readonly path: string; readonly body: unknown }[] = [];
    const fetchLike = ((input: string, init: RequestInit) => {
      const path = input.replace("https://serveur.test/functions/v1/jeu/", "");
      calls.push({ path, body: JSON.parse(init.body as string) });
      const reply = answer(path);
      return reply instanceof Error ? Promise.reject(reply) : Promise.resolve(reply);
    }) as typeof fetch;
    const made = createApi({
      former: false,
      ...{ url: "https://serveur.test", key: "k", fetch: fetchLike, now: () => START },
      storage: shelf({ "o27.session.v1": JSON.stringify({ access: "A", refresh: "R" }) }),
    });
    return { api: made, calls };
  };

  it("la visite apporte les pillages ; rien d'un serveur d'avant, ni d'une réponse abîmée", async () => {
    let more: object = { friendRaids: both };
    const t = api(() => new Response(JSON.stringify({ state, absence, ...more })));
    expect((await t.api.fetchState()).friendRaids).toEqual(both);
    for (more of [{}, { friendRaids: "x" }, { friendRaids: { raiding: 3 } }])
      expect((await t.api.fetchState()).friendRaids).toEqual({ raiding: [], raidedBy: [] });
    more = { friendRaids: null };
    expect((await t.api.fetchState()).friendRaids).toBeNull();
  });

  it("un envoi de { compris } en échec est compté, une réussite ne l'est pas (C-05)", async () => {
    const counted = shelf();
    countGesturesOn(counted);
    try {
      const failed = (status: number): Response => new Response("", { status });
      for (const [answer, count] of [
        [new Response("{}"), undefined],
        [failed(500), 1],
        [failed(429), 2],
        [new Error("réseau"), 3],
      ] as const) {
        api(() => answer).api.raiderSeen?.(4);
        await answersIn();
        expect(pendingGestures(counted).friendRaidedUnsent).toBe(count);
      }
    } finally {
      countGesturesOn(null);
    }
  });

  it("fermer la fenêtre envoie { compris } à /amis ; une panne n'arrête rien (F-05)", async () => {
    for (const answer of [
      new Response("{}"),
      new Response("", { status: 500 }),
      new Error("réseau"),
    ]) {
      const t = api(() => answer);
      stopWhenTooOld(t.api).remote.raiderSeen?.(4);
      await answersIn();
      expect(t.calls).toEqual([{ path: "amis", body: { compris: 4 } }]);
    }
  });
});

describe("ce que l'écran en lit", () => {
  let stop = (): void => undefined;
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"], now: START });
  });
  afterEach(() => {
    stop();
    vi.useRealTimers();
  });

  function playing(answer: () => Promise<FriendRaidsRead>) {
    const store = createStore({
      ...{ clock: () => Date.now(), storage: shelf(), newSeed: () => 1 },
      remote: {
        fetchState: async () => ({ state, absence, friendRaids: await answer() }),
        sendOrder: () => Promise.reject(new Error("aucun ordre attendu")),
      },
    });
    stop = store.start();
    return store;
  }

  it("fermée pendant une visite, elle ne se rouvre pas à sa réponse", async () => {
    let answer = Promise.resolve(both);
    const store = playing(() => answer);
    await answersIn();
    let release: (reply: FriendRaidsRead) => void = () => undefined;
    answer = new Promise((resolve) => {
      release = resolve;
    });
    store.back();
    store.closeRaider(4, true);
    release(both);
    await answersIn();
    expect(store.getRaider()).toEqual(bo);
    store.closeRaider(9, false);
    expect(store.getRaider()).toBeNull();
    answer = Promise.resolve({ raiding: [], raidedBy: [ala] });
    store.back();
    await answersIn();
    expect(store.getRaider()).toEqual(ala);
  });

  it("l'ami à l'écran le reste quand une visite en apporte un autre", async () => {
    let sent: FriendRaidsRead = { raiding: [], raidedBy: [bo] };
    const store = playing(() => Promise.resolve(sent));
    await answersIn();
    expect(store.getRaider()).toEqual(bo);
    sent = both;
    store.back();
    await answersIn();
    expect(store.getRaider()).toEqual(bo);
    store.closeRaider(9, true);
    expect(store.getRaider()).toEqual(ala);
    sent = { raiding: [], raidedBy: [{ ...ala, id: 5 }] };
    store.back();
    await answersIn();
    expect(store.getRaider()?.id).toBe(5);
  });

  it("un ami après l'autre ; ce que le serveur renvoie revient à la visite suivante", async () => {
    const heard: number[] = [];
    let sent: FriendRaidsRead = both;
    const remote: Remote = {
      fetchState: () => Promise.resolve({ state, absence, friendRaids: sent }),
      sendOrder: () => Promise.reject(new Error("aucun ordre attendu")),
      raiderSeen: (id) => {
        heard.push(id);
      },
    };
    const deps = { clock: () => Date.now(), storage: shelf(), newSeed: () => 1 };
    const store = createStore({ ...deps, remote });
    expect([store.getRaider(), store.getRaiding()]).toEqual([null, []]);
    stop = store.start();
    await answersIn();
    expect([store.getRaider(), store.getRaiding()]).toEqual([ala, [12]]);
    store.closeRaider(4, true);
    expect(store.getRaider()).toEqual(bo);
    store.closeRaider(9, false);
    expect(store.getRaider()).toBeNull();
    expect(heard).toEqual([4]);
    sent = { raiding: [], raidedBy: [bo] };
    store.back();
    await answersIn();
    expect([store.getRaider(), store.getRaiding()]).toEqual([bo, []]);
  });

  it("sans serveur, il n'y a jamais rien", () => {
    const store = createStore({ clock: () => START, storage: shelf(), newSeed: () => 1 });
    stop = store.start();
    store.closeRaider(4, true);
    expect([store.getRaider(), store.getRaiding()]).toEqual([null, []]);
  });
});
