import { advance, createPlayer, inFirstHour, stampPresence, summarizeAbsence } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStore } from "./store";
import type { Remote } from "./store";

const HOUR = BALANCE.energy.firstRefillSeconds * 1000;
const PAUSE = BALANCE.energy.firstRefillPauseSeconds * 1000;
const WITHIN = BALANCE.energy.firstRefillWithinSeconds * 1000;
const BIRTH = 10 * HOUR;
const QUIET = createPlayer(5, 0, 0);
const NO_NEWS = summarizeAbsence(QUIET, QUIET);

const leftOf = (state: PlayerState): number =>
  (state.firstHour?.leftMs ?? 0) + Math.max(0, state.energyAt - state.now);

function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
}

describe("la première heure sur l'appareil", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(BIRTH);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("rouvrir la page ne la rallonge pas", () => {
    const storage = memory();
    const open = (): PlayerState => {
      const store = createStore({ clock: () => Date.now(), storage, newSeed: () => 1 });
      const stop = store.start();
      vi.advanceTimersByTime(300);
      store.send({ type: "choosePigment", pigment: "madder" });
      const state = store.getState();
      stop();
      return state;
    };
    const first = open();
    expect(leftOf(first)).toBe(HOUR - 300);
    vi.setSystemTime(BIRTH + HOUR / 2);
    const back = open();
    expect(leftOf(back)).toBeLessThanOrEqual(HOUR - PAUSE);
    expect(back.firstHour?.endsBy).toBe(first.firstHour?.endsBy);
    vi.setSystemTime(BIRTH + WITHIN);
    expect(inFirstHour(open())).toBe(false);
  });

  it("page cachée puis revenue : le reste est gardé", async () => {
    let server = createPlayer(5, 0, BIRTH);
    const remote: Remote = {
      fetchState: () => {
        server = stampPresence(advance(server, Date.now()).state, Date.now());
        return Promise.resolve({ state: server, absence: NO_NEWS });
      },
      sendOrder: () => Promise.reject(new Error("aucun ordre attendu")),
    };
    const store = createStore({
      clock: () => Date.now(),
      storage: memory(),
      newSeed: () => 1,
      remote,
    });
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(20);
    store.leave();
    await vi.advanceTimersByTimeAsync(20);
    const gone = leftOf(server);
    vi.setSystemTime(BIRTH + 2 * HOUR);
    store.back();
    await vi.advanceTimersByTimeAsync(20);
    expect(leftOf(server)).toBeGreaterThan(HOUR - PAUSE - 1000);
    expect(leftOf(server)).toBeLessThanOrEqual(gone - PAUSE);
    expect(inFirstHour(store.getState())).toBe(true);
    stop();
  });

  it("la partie du serveur remplace celle de l'appareil, avec son heure à elle", async () => {
    for (const born of [BIRTH - PAUSE / 2, BIRTH - 2 * PAUSE]) {
      const server = createPlayer(5, 0, born);
      const remote: Remote = {
        fetchState: () =>
          Promise.resolve({ state: advance(server, Date.now()).state, absence: NO_NEWS }),
        sendOrder: () => Promise.reject(new Error("aucun ordre attendu")),
      };
      const store = createStore({
        clock: () => Date.now(),
        storage: memory(),
        newSeed: () => 1,
        remote,
      });
      const stop = store.start();
      expect(inFirstHour(store.getState())).toBe(true);
      await vi.advanceTimersByTimeAsync(20);
      expect(inFirstHour(store.getState())).toBe(born + PAUSE > Date.now());
      expect(store.getState().seed).toBe(5);
      stop();
      vi.setSystemTime(BIRTH);
    }
  });
});
