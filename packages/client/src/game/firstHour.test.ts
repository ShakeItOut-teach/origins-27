import { advance, createPlayer, inFirstHour, summarizeAbsence } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStore } from "./store";
import type { Remote } from "./store";

const HOUR = BALANCE.energy.firstRefillSeconds * 1000;
const BIRTH = 10 * HOUR;
const QUIET = createPlayer(5, 0, 0);
const NO_NEWS = summarizeAbsence(QUIET, QUIET);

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
      store.send({ type: "harvest", taps: 1 });
      const state = store.getState();
      stop();
      return state;
    };
    const end = open().energyAt;
    expect(end).toBe(BIRTH + HOUR);
    vi.setSystemTime(BIRTH + HOUR / 2);
    expect(open().energyAt).toBe(end);
    vi.setSystemTime(BIRTH + HOUR + 1);
    expect(inFirstHour(open())).toBe(false);
  });

  it("la partie du serveur remplace celle de l'appareil, avec son heure à elle", async () => {
    for (const born of [BIRTH - HOUR / 2, BIRTH - 2 * HOUR]) {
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
      expect(inFirstHour(store.getState())).toBe(born + HOUR > Date.now());
      expect(store.getState().seed).toBe(5);
      stop();
      vi.setSystemTime(BIRTH);
    }
  });
});
