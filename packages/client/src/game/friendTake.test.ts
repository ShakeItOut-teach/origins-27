import type { PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { openFriendChests } from "./friendTake";
import { createStore } from "./store";

function table(chests: number, arrival = 0) {
  const store = createStore({
    clock: () => 1_000,
    newSeed: () => 7,
    storage: { getItem: () => null, setItem: () => undefined },
  });
  const born = store.getState();
  const state: PlayerState = { ...born, heroes: { ...born.heroes, chests, arrival } };
  const send = vi.fn(store.send);
  return { opener: { getState: () => state, send }, send };
}

describe("les coffres d'ami pris s'ouvrent aussitôt", () => {
  it("dix à la fois au plus, le reste ensuite ; jamais plus que ceux qu'on a", () => {
    const { opener, send } = table(12);
    expect(openFriendChests(opener, 11)?.left).toBe(1);
    expect(send).toHaveBeenLastCalledWith({ type: "openHeroChest", count: HEROES.openAtOnce });
    const few = table(1);
    openFriendChests(few.opener, 11);
    expect(few.send).toHaveBeenLastCalledWith({ type: "openHeroChest", count: 1 });
  });

  it("rien à ouvrir, ou les coffres d'arrivée pas encore ouverts : aucun ordre", () => {
    for (const { opener, send } of [table(0), table(12, 3)]) {
      expect(openFriendChests(opener, 11)).toBeNull();
      expect(send).not.toHaveBeenCalled();
    }
    const { opener, send } = table(12);
    expect(openFriendChests(opener, 0)).toBeNull();
    expect(send).not.toHaveBeenCalled();
  });
});
