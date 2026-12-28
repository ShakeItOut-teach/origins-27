import { createPlayer, serializeState } from "@o27/core";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createApi } from "./api";
import { ARRIVAL_STEPS_KEY } from "./arrival";
import { dropOrphanGame, forgetGame } from "./orphanGame";
import { PASSAGE_KEY } from "./passageRecord";
import { device } from "./passageServer.fixture";
import { ACCOUNT_RETRY_MS } from "./retry";
import { SESSION_KEY } from "./session";
import { SAVE_KEY, createStore } from "./store";
import { TUTORIALS_KEY } from "./tutorial";

const START = 1_000_000;
const KEPT = {
  [SAVE_KEY]: serializeState(createPlayer(7, START, START)),
  [ARRIVAL_STEPS_KEY]: "{}",
  [TUTORIALS_KEY]: "{}",
};

function opened(initial: Record<string, string>) {
  const items = new Map(Object.entries(initial));
  const storage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
    removeItem: (key: string) => {
      items.delete(key);
    },
  };
  const asked: string[] = [];
  const fetchFull = ((url: string) => {
    asked.push(url.replace("https://serveur.test", ""));
    return Promise.resolve(new Response("{}", { status: 429 }));
  }) as typeof fetch;
  const api = createApi({
    former: false,
    ...{ url: "https://serveur.test", key: "k", fetch: fetchFull, storage },
    now: () => Date.now(),
  });
  dropOrphanGame(storage);
  const store = createStore({ clock: () => Date.now(), storage, newSeed: () => 1, remote: api });
  return { api, store, items, asked };
}

let stop = (): void => undefined;
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
});
afterEach(() => {
  stop();
  vi.useRealTimers();
});

it.each([
  ["aucune", {}],
  ["effacée", { [SESSION_KEY]: "" }],
  ["abîmée", { [SESSION_KEY]: "{" }],
])(
  "une partie gardée sans session ne s'ouvre pas : le refus se dit, aucun ordre ne part (%s)",
  async (_, session) => {
    const t = opened({ ...KEPT, ...session });
    expect(t.store.isReady()).toBe(false);
    expect(t.items.has(ARRIVAL_STEPS_KEY)).toBe(false);
    expect(t.items.has(TUTORIALS_KEY)).toBe(false);
    stop = t.store.start();
    await vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_MS);
    expect(t.api.session.crowded()).toBe(true);
    expect(t.store.isReady()).toBe(false);
    expect(t.asked).toEqual(["/auth/v1/signup", "/auth/v1/signup"]);
  },
);

it("une partie partie dans l'application n'est pas neuve : un lien par courriel garde les tutos", () => {
  const t = opened({ ...KEPT, [SESSION_KEY]: "", [PASSAGE_KEY]: '{"step":"gone"}' });
  expect(t.store.isReady()).toBe(false);
  expect(t.items.has(ARRIVAL_STEPS_KEY)).toBe(false);
  expect(t.items.get(TUTORIALS_KEY)).toBe("{}");
});

const SESSION = JSON.stringify({ access: "A", refresh: "R" });
function played(session: string) {
  const { storage } = device();
  for (const [key, value] of Object.entries({ ...KEPT, [SESSION_KEY]: session }))
    storage.setItem(key, value);
  return storage;
}

it("recommencer oublie les tutos avant qu'un compte s'ouvre pour le code", () => {
  const storage = played("");
  forgetGame(storage);
  storage.setItem(SESSION_KEY, SESSION);
  dropOrphanGame(storage);
  expect([...storage.items.keys()]).toEqual([SESSION_KEY]);
});

it("recommencer garde les tutos d'une partie rouverte dans un autre onglet", () => {
  const storage = played(SESSION);
  forgetGame(storage);
  expect([...storage.items.keys()].sort()).toEqual([SESSION_KEY, TUTORIALS_KEY].sort());
});

it("avec une session lisible, la partie gardée reste", () => {
  const t = opened({ ...KEPT, [SESSION_KEY]: JSON.stringify({ access: "A", refresh: "R" }) });
  expect(t.store.isReady()).toBe(true);
  expect(t.store.getState().seed).toBe(7);
  expect(t.items.has(ARRIVAL_STEPS_KEY)).toBe(true);
  expect(t.items.has(TUTORIALS_KEY)).toBe(true);
});
