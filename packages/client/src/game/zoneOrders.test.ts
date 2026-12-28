import { DAY_MS, MICRO, applyOrder, createPlayer, serializeState } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStore } from "./store";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 26 * DAY_MS;
const PLENTY = { sugar: 9_000 * MICRO, bricks: 9_000 * MICRO, proteins: 9_000 * MICRO };
const NOTHING = { sugar: 0, bricks: 0, proteins: 0 };
const DOWN: Order = { type: "descend", zone: 0 };
const RISE: Order = { type: "migrate" };

const dweller = (change: Partial<PlayerState> = {}): PlayerState => ({
  ...createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 }),
  tier: 9,
  zone: 1,
  resources: PLENTY,
  nightStart: null,
  nextRaidAt: NOW + 9 * DAY_MS,
  ...change,
});

async function play(change: Partial<PlayerState>, orders: readonly Order[], failures = 0) {
  let server = dweller(change);
  let left = failures;
  const received: string[] = [];
  const store = createStore({
    clock: () => NOW,
    storage: { getItem: () => serializeState(dweller()), setItem: () => undefined },
    newSeed: () => 7,
    newId: () => "ordre",
    remote: {
      fetchState: () => Promise.reject(new Error("pas de visite")),
      sendOrder: (_id, order) => {
        left -= 1;
        if (left >= 0) return Promise.reject(new Error("réseau coupé"));
        received.push(order.type);
        const result = applyOrder(server, order, NOW);
        if (result.ok) server = result.state;
        return Promise.resolve({ state: server, refused: !result.ok });
      },
    },
  });
  for (const order of orders) expect(store.send(order).ok, order.type).toBe(true);
  await vi.advanceTimersByTimeAsync(10_000);
  return { received, server, shown: store.getState() };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("deux changements de zone de suite (ADR 0243)", () => {
  it("une descente refusée par le serveur n'envoie aucune remontée en attente, rien n'est payé", async () => {
    const attacked = { shieldUntil: 0, nextRaidAt: NOW + 60_000 };
    const { received, server, shown } = await play(attacked, [DOWN, RISE, RISE]);
    expect(received).toEqual(["descend"]);
    expect([server.zone, shown.zone]).toEqual([1, 1]);
    expect(shown.resources).toEqual(PLENTY);
  });

  it("une remontée refusée n'envoie pas la descente qui la suit", async () => {
    const { received, shown } = await play({ resources: NOTHING }, [
      RISE,
      { type: "descend", zone: 1 },
    ]);
    expect(received).toEqual(["migrate"]);
    expect(shown.zone).toBe(1);
  });

  it("la descente acceptée, la remontée part, même après un envoi raté", async () => {
    const { received, shown } = await play({}, [DOWN, RISE], 1);
    expect(received).toEqual(["descend", "migrate"]);
    expect(shown.zone).toBe(1);
  });
});
