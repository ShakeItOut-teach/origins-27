import { createPlayer, serializeState } from "@o27/core";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createApi } from "./api";
import { CALL_MS } from "./callTime";
import { RETRY_MS } from "./retry";
import { SESSION_KEY } from "./session";
import { SAVE_KEY, createStore } from "./store";

const START = 1_000_000;
const ORDER = "/functions/v1/jeu/ordre";

function muteServer(initial: Record<string, string>, headers = false) {
  const items = new Map(Object.entries(initial));
  const storage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
  const calls: { path: string; body: { orderId?: string } }[] = [];
  const fetchMute = ((url: string, init: RequestInit) => {
    calls.push({
      path: url.replace("https://serveur.test", ""),
      body: JSON.parse(init.body as string) as { orderId?: string },
    });
    const cut = new Promise<never>((_, reject) => {
      init.signal?.addEventListener("abort", () => {
        reject(new Error("coupé"));
      });
    });
    return headers ? Promise.resolve({ ok: true, status: 200, json: () => cut }) : cut;
  }) as unknown as typeof fetch;
  const remote = createApi({
    former: false,
    ...{ url: "https://serveur.test", key: "k", fetch: fetchMute, storage },
    now: () => Date.now(),
  });
  const store = createStore({ clock: () => Date.now(), storage, newSeed: () => 1, remote });
  return { store, to: (path: string) => calls.filter((call) => call.path === path) };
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
  ["une demande muette", false],
  ["une réponse dont le corps ne vient jamais", true],
])("%s est coupée, puis redemandée", async (_, headers) => {
  const { store, to } = muteServer({}, headers);
  stop = store.start();
  await vi.advanceTimersByTimeAsync(CALL_MS - 1);
  expect(store.isSilent()).toBe(false);
  await vi.advanceTimersByTimeAsync(1);
  expect(store.isSilent()).toBe(true);
  expect(to("/auth/v1/signup")).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(RETRY_MS);
  expect(to("/auth/v1/signup")).toHaveLength(2);
});

it("un ordre muet est coupé, puis renvoyé avec le même identifiant", async () => {
  const { store, to } = muteServer({
    [SESSION_KEY]: JSON.stringify({ access: "A", refresh: "R" }),
    [SAVE_KEY]: serializeState(createPlayer(7, START, START)),
  });
  stop = store.start();
  store.send({ type: "choosePigment", pigment: "cobalt" });
  await vi.advanceTimersByTimeAsync(CALL_MS + RETRY_MS);
  const ids = to(ORDER).map((call) => call.body.orderId);
  expect(ids).toHaveLength(2);
  expect(ids[0]).toBe(ids[1]);
});
