import {
  createPlayer,
  humanCard as cardOf,
  shownName,
  speciesOf,
  summarizeAbsence,
  withCrowd,
} from "@o27/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStore } from "./store";
import type { Remote } from "./store";

const START = 1_000_000;
const born = createPlayer(7, START, START, { worldSeed: 27, slot: 4 });
const server = withCrowd(born, { cards: [cardOf(born)] });
const latin = speciesOf(server).name;

function game() {
  const items = new Map<string, string>();
  const at = () => ({ ...server, now: Date.now() });
  const sendOrder = vi.fn(() => Promise.resolve({ state: at(), refused: false }));
  const remote: Remote = {
    fetchState: () =>
      Promise.resolve({ state: at(), absence: summarizeAbsence(server, server), sanction: null }),
    sendOrder,
  };
  const store = createStore({
    clock: () => Date.now(),
    newSeed: () => 1,
    remote,
    storage: {
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, value) => {
        items.set(key, value);
      },
    },
  });
  return { store, sendOrder };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
});
afterEach(() => {
  vi.useRealTimers();
});

describe("un nom choisi, partout dans le jeu, sans recharger", () => {
  it("l'écran l'apprend aussitôt, et l'ancien nom rendu par un autre serveur ne revient pas", async () => {
    const { store, sendOrder } = game();
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(2000);
    expect(shownName(store.getState())).toBe(latin);
    const heard = vi.fn();
    store.subscribe(heard);
    store.renamed("Mirtal", Date.now());
    expect(heard).toHaveBeenCalled();
    expect(shownName(store.getState())).toBe("Mirtal");
    store.send({ type: "choosePigment", pigment: "madder" });
    await vi.advanceTimersByTimeAsync(20_000);
    expect(sendOrder).toHaveBeenCalled();
    expect(shownName(store.getState())).toBe("Mirtal");
    stop();
  });
});
