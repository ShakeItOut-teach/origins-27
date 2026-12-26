import { createPlayer, summarizeAbsence } from "@o27/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApi } from "./api";
import { FRIEND_KEY, keptFriend } from "./friendLink";
import { countGesturesOn, pendingGestures } from "./gestures";
import { ACCOUNT_RETRY_MS, RETRY_MS } from "./retry";
import { duel } from "./sorties.fixture";
import { createStore } from "./store";

const START = 1_000_000;
const state = createPlayer(5, START, START);
const visited = { state, absence: summarizeAbsence(state, state), created: true, friend: "near" };

type Answer = "full" | "down" | "off" | "broken" | "open";

function shelf(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

function visitor(first: Answer, initial: Record<string, string> = {}) {
  const storage = shelf(initial);
  const line = { answer: first, visits: true, state };
  const signups: number[] = [];
  const bodies: unknown[] = [];
  const reply = (path: string): Response => {
    if (!path.includes("signup"))
      return line.visits
        ? new Response(JSON.stringify({ ...visited, state: line.state }))
        : new Response("{}", { status: 503 });
    signups.push(Date.now() - START);
    if (line.answer === "open")
      return new Response(JSON.stringify({ access_token: "A", refresh_token: "R" }));
    if (line.answer === "broken") return new Response("{}");
    const [status, error_code] =
      line.answer === "full"
        ? [429, "over_request_rate_limit"]
        : [line.answer === "off" ? 422 : 503, "autre"];
    return new Response(JSON.stringify({ error_code }), { status });
  };
  const fetchLike = ((path: string, init: RequestInit) => {
    if (path.includes("/etat")) bodies.push(JSON.parse(init.body as string));
    return Promise.resolve(reply(path));
  }) as typeof fetch;
  const api = createApi({
    ...{ url: "https://serveur.test", key: "k", fetch: fetchLike, storage },
    now: () => Date.now(),
  });
  const store = createStore({
    ...{ clock: () => Date.now(), storage, newSeed: () => 1, remote: api },
  });
  return { api, store, storage, line, signups, bodies };
}

let stop = (): void => undefined;
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
});
afterEach(() => {
  stop();
  countGesturesOn(null);
  vi.useRealTimers();
});

describe("trop de comptes créés sur cette connexion (ADR 0214, 0218)", () => {
  it("le refus se dit, et le jeu redemande au rythme des places, pas toutes les trois secondes", async () => {
    const t = visitor("full");
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(t.api.session.crowded()).toBe(true);
    expect(t.store.isReady()).toBe(false);
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS * 4);
    expect(t.signups).toEqual([0, 1, 2, 3, 4].map((turn) => turn * ACCOUNT_RETRY_MS));
  });

  it("une place se libère : le jeu s'ouvre seul, près de l'ami dont le lien a attendu", async () => {
    const t = visitor("full", { [FRIEND_KEY]: "K7PM2Q" });
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS);
    expect(keptFriend(t.storage)).toBe("K7PM2Q");
    t.line.answer = "open";
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS);
    expect(t.store.isReady()).toBe(true);
    expect(t.api.session.crowded()).toBe(false);
    expect(t.bodies).toEqual([{ ami: "K7PM2Q" }]);
    expect(t.store.getInvited()).toEqual({ code: "K7PM2Q", arrival: "near" });
    const asked = t.signups.length;
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS * 4);
    expect(t.signups).toHaveLength(asked);
  });

  it.each(["down", "off", "broken"] as const)(
    "une panne n'est pas ce refus : « %s » ne le dit pas, et se réessaie comme avant",
    async (answer) => {
      const t = visitor(answer);
      stop = t.store.start();
      await vi.advanceTimersByTimeAsync(RETRY_MS * 2);
      expect(t.api.session.crowded()).toBe(false);
      expect(t.signups).toEqual([0, RETRY_MS, RETRY_MS * 2]);
    },
  );

  it("une panne pendant l'attente laisse le message, sans page vide entre deux essais", async () => {
    const t = visitor("full");
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(0);
    t.line.answer = "down";
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS + RETRY_MS);
    expect(t.api.session.crowded()).toBe(true);
  });

  it("le compte créé, une panne du jeu ne passe plus pour ce refus", async () => {
    const t = visitor("full");
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(0);
    Object.assign(t.line, { answer: "open", visits: false });
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS);
    expect(t.store.isReady()).toBe(false);
    expect(t.api.session.crowded()).toBe(false);
  });

  it("aller et revenir redemande tout de suite, sans multiplier les essais suivants", async () => {
    const t = visitor("full");
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(1_000);
    for (let turn = 0; turn < 5; turn++) {
      t.store.leave();
      await vi.advanceTimersByTimeAsync(100);
      t.store.back();
      await vi.advanceTimersByTimeAsync(100);
    }
    expect(t.signups).toContain(1_100);
    const asked = t.signups.length;
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS * 3);
    expect(t.signups).toHaveLength(asked + 3);
  });

  it("après cette attente, le suivi des combats du serveur marche comme avant", async () => {
    const t = visitor("full");
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(1_000);
    t.store.leave();
    t.store.back();
    await vi.advanceTimersByTimeAsync(1_000);
    const begun = duel();
    Object.assign(t.line, { answer: "open", state: duel({ resolveAt: begun.now + 1_000 }) });
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS);
    expect(t.store.isReady()).toBe(true);
    const asked = t.bodies.length;
    await vi.advanceTimersByTimeAsync(31_000);
    expect(t.bodies.length).toBeGreaterThan(asked);
  });

  it("compté une fois par ouverture, et envoyé avec la première visite (C-17)", async () => {
    const t = visitor("full");
    countGesturesOn(t.storage);
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS * 2);
    expect(pendingGestures(t.storage)).toEqual({ crowdedSeen: 1 });
    t.line.answer = "open";
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS);
    expect(t.bodies).toEqual([{ gestures: { crowdedSeen: 1 } }]);
    expect(pendingGestures(t.storage)).toEqual({});
  });
});
