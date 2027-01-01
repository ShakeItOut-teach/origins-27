import { createPlayer, serializeState, summarizeAbsence } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApi } from "./api";
import { countGesturesOn, pendingGestures } from "./gestures";
import { duel } from "./sorties.fixture";
import { createStore } from "./store";
import type { Remote } from "./store";
import { ClientTooOld, stopWhenTooOld } from "./tooOld";

/**
 * Un site resté ouvert pendant qu'une nouvelle version partait en ligne (règle C-16, R-06) :
 * le serveur envoie une partie en version 99, que ce site ne sait pas lire. Avant, l'ordre et
 * l'état repartaient toutes les 3 s, pour toujours, sans rien dire.
 */
const START = 1_000_000;

function memory(initial: Record<string, string> = {}) {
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

const state = createPlayer(5, START, START);
const newer = { ...(JSON.parse(serializeState(state)) as object), version: 99 };
const absence = summarizeAbsence(state, state);

/** Un serveur plus récent que ce site : chaque réponse porte une partie en version 99. */
function newerServer() {
  const calls: string[] = [];
  const fetchLike = ((input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    calls.push(url.replace("https://serveur.test", ""));
    return Promise.resolve(
      new Response(JSON.stringify({ state: newer, absence }), { status: 200 }),
    );
  }) as typeof fetch;
  const api = createApi({
    former: false,
    url: "https://serveur.test",
    key: "k",
    fetch: fetchLike,
    storage: memory({ "o27.session.v1": JSON.stringify({ access: "A", refresh: "R" }) }),
    now: () => START,
  });
  return { api, calls };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
});
afterEach(() => {
  vi.useRealTimers();
  countGesturesOn(null);
});

describe("un site plus ancien que le serveur (R-06)", () => {
  it("la réponse lève l'erreur typée clientTooOld, pour l'état comme pour un ordre", async () => {
    const { api } = newerServer();
    const read = api.fetchState();
    await expect(read).rejects.toBeInstanceOf(ClientTooOld);
    await expect(read).rejects.toMatchObject({ code: "clientTooOld" });
    await expect(
      api.sendOrder("ordre-1", { type: "choosePigment", pigment: "madder" }),
    ).rejects.toBeInstanceOf(ClientTooOld);
  });

  it("un état de version 99 ne déclenche aucun réessai : le site passe à « mise à jour »", async () => {
    const { api, calls } = newerServer();
    const guarded = stopWhenTooOld(api);
    let notified = 0;
    guarded.outdated.subscribe(() => {
      notified += 1;
    });
    let n = 0;
    const store = createStore({
      clock: () => Date.now(),
      storage: memory(),
      newSeed: () => 1,
      remote: guarded.remote,
      newId: () => `ordre-${String((n += 1))}`,
    });
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    expect(calls).toEqual(["/functions/v1/jeu/etat"]);
    expect(guarded.outdated.isOutdated()).toBe(true);
    expect(notified).toBe(1);
    // Une minute plus tard : toujours un seul appel. Avant, il en partait un toutes les 3 s.
    await vi.advanceTimersByTimeAsync(60_000);
    expect(calls).toEqual(["/functions/v1/jeu/etat"]);
    // Un ordre du joueur ne part plus non plus.
    store.send({ type: "choosePigment", pigment: "madder" });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(calls).toEqual(["/functions/v1/jeu/etat"]);
    expect(notified).toBe(1);
    stop();
  });

  it("un ordre refusé pour cette raison n'est pas renvoyé toutes les 3 s", async () => {
    let sent = 0;
    const remote: Remote = {
      fetchState: () => new Promise(() => undefined),
      sendOrder: () => {
        sent += 1;
        return Promise.reject(new ClientTooOld());
      },
    };
    const guarded = stopWhenTooOld(remote);
    const store = createStore({
      clock: () => Date.now(),
      storage: memory(),
      newSeed: () => 1,
      remote: guarded.remote,
      newId: () => "ordre-1",
    });
    const stop = store.start();
    store.send({ type: "choosePigment", pigment: "madder" });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(sent).toBe(1);
    expect(guarded.outdated.isOutdated()).toBe(true);
    stop();
  });

  it("une panne ordinaire, elle, se réessaie comme avant", async () => {
    let tries = 0;
    const remote: Remote = {
      fetchState: () => {
        tries += 1;
        return Promise.reject(new Error("réseau coupé"));
      },
      sendOrder: () => Promise.reject(new Error("réseau coupé")),
    };
    const guarded = stopWhenTooOld(remote);
    const store = createStore({
      clock: () => Date.now(),
      storage: memory(),
      newSeed: () => 1,
      remote: guarded.remote,
    });
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(3000 * 3 + 10);
    expect(tries).toBe(4);
    expect(guarded.outdated.isOutdated()).toBe(false);
    stop();
  });

  it("la sorte de visite traverse la garde", async () => {
    const told: (boolean | undefined)[] = [];
    let server: PlayerState = state;
    const remote: Remote = {
      fetchState: (back) => {
        told.push(back);
        return Promise.resolve({ state: { ...server, now: Date.now() }, absence: null });
      },
      sendOrder: () => new Promise(() => undefined),
    };
    const store = createStore({
      clock: () => Date.now(),
      storage: memory(),
      newSeed: () => 1,
      remote: stopWhenTooOld(remote).remote,
    });
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    expect(told).toEqual([true]);
    store.leave();
    await vi.advanceTimersByTimeAsync(10);
    expect(told).toEqual([true, false]);
    server = duel({ resolveAt: Date.now() + 1000 });
    store.back();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(told).toEqual([true, false, true, false]);
    stop();
  });

  it("l'écran « mise à jour » est compté une seule fois, sans le joueur (C-17)", async () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const { api } = newerServer();
    const guarded = stopWhenTooOld(api);
    const first = guarded.remote.fetchState();
    const second = guarded.remote.sendOrder("ordre-1", {
      type: "choosePigment",
      pigment: "madder",
    });
    await vi.advanceTimersByTimeAsync(10);
    expect(pendingGestures(shelf)).toEqual({ tooOldSeen: 1 });
    void first;
    void second;
  });

  it("ne prévient plus celui qui a cessé d'écouter", async () => {
    const { api } = newerServer();
    const guarded = stopWhenTooOld(api);
    let notified = 0;
    const stopListening = guarded.outdated.subscribe(() => {
      notified += 1;
    });
    stopListening();
    void guarded.remote.fetchState();
    await vi.advanceTimersByTimeAsync(10);
    expect(guarded.outdated.isOutdated()).toBe(true);
    expect(notified).toBe(0);
  });
});
