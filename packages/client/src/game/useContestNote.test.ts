import {
  DAY_MS,
  advance,
  contestProgress,
  createPlayer,
  partyOf,
  serializeState,
  withCrowd,
} from "@o27/core";
import type { GameEvent, PlayerState, RewardChest } from "@o27/core";
import { useSyncExternalStore } from "react";
import type * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { answersIn, mountLive } from "./liveHooks.fixture";
import { humanCard } from "./human.fixture";
import { SAVE_KEY, createStore } from "./store";
import { useContestNote } from "./useContestNote";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

const END = 604_800_000;

function won(level: number, at = END): RewardChest {
  return { kind: "contest", at, level, sugar: 1, bricks: 1, proteins: 1, energy: 0, boosts: 1 };
}

function play(asking: boolean) {
  const born = createPlayer(7, 0, 1000);
  const ticks = new Set<() => void>();
  const heard = new Set<(events: readonly GameEvent[]) => void>();
  const news = { asking };
  const store = {
    subscribe: (tick: () => void) => {
      ticks.add(tick);
      return () => ticks.delete(tick);
    },
    onEvents: (listen: (events: readonly GameEvent[]) => void) => {
      heard.add(listen);
      return () => {
        heard.delete(listen);
      };
    },
    awaitsNews: () => news.asking,
  };
  const live = mountLive(
    (state: Pick<PlayerState, "chests">) => useContestNote(store, state),
    born,
  );
  const now = () => live.tree() as ReturnType<typeof useContestNote>;
  return {
    note: () => now().note,
    close: () => {
      now().close();
    },
    chests: (...chests: readonly RewardChest[]) => {
      live.set({ ...born, chests });
    },
    end: (rank: number, ...ends: readonly number[]) => {
      const over = (ends.length === 0 ? [END] : ends).map((at): GameEvent => ({
        type: "contestEnded",
        at,
        week: 0,
        theme: "power",
        rank,
        score: 9,
      }));
      for (const listen of heard) listen(over);
    },
    answered: () => {
      news.asking = false;
      for (const tick of ticks) tick();
    },
  };
}

describe("la note de fin du concours (ADR 0259)", () => {
  it("la note dit le rang du coffre rendu par le serveur, jamais celui de l'appareil", () => {
    const game = play(false);
    game.chests(won(9, END - 1), won(3));
    game.end(1);
    expect(game.note()).toEqual({ rank: 3 });
  });

  it("tant que le serveur n'a pas répondu, pas de note", () => {
    const game = play(true);
    game.chests(won(1));
    game.end(1);
    expect(game.note()).toBeNull();
    game.chests(won(3));
    game.answered();
    expect(game.note()).toEqual({ rank: 3 });
  });

  it("jeu fermé avant minuit, un humain devant : le rang de la note est celui du coffre", async () => {
    const start = 1_800_000_000_000;
    const eve = start + 8 * DAY_MS - 1000;
    const born = createPlayer(7, start, eve, { worldSeed: 27, slot: 4 });
    const kept: PlayerState = {
      ...advance({ ...born, tier: 7, contest: { week: 1, base: 0 } }, eve).state,
      troops: partyOf({ hunter: 900_000 }),
      nextRaidAt: eve + 40 * DAY_MS,
    };
    const ahead = { ...humanCard(9), week: 1, contest: contestProgress(kept) * 2, seenAt: eve };
    const now = eve + 3_600_000;
    const real = advance(withCrowd(kept, { cards: [ahead] }), now).state;
    let answer = (): void => undefined;
    const store = createStore({
      clock: () => now,
      storage: {
        getItem: (key) => (key === SAVE_KEY ? serializeState(kept) : null),
        setItem: () => undefined,
      },
      newSeed: () => 1,
      remote: {
        fetchState: () =>
          new Promise((done) => {
            answer = () => {
              done({ state: real, absence: null });
            };
          }),
        sendOrder: () => Promise.reject(new Error("aucun ordre attendu")),
      },
    });
    const ended: number[] = [];
    store.onEvents((events) => {
      for (const event of events) if (event.type === "contestEnded") ended.push(event.rank);
    });
    const live = mountLive(
      () => useContestNote(store, useSyncExternalStore(store.subscribe, store.getState)).note,
      {},
    );
    const stop = store.start();
    expect(ended).toEqual([1]);
    expect(live.tree()).toBeNull();
    answer();
    await answersIn();
    expect(live.tree()).toEqual({ rank: 2 });
    expect(real.chests.find(({ kind }) => kind === "contest")?.level).toBe(2);
    stop();
  });

  it("deux fins dans la même absence : la note dit le rang du coffre gagné à la première", () => {
    const game = play(false);
    game.chests(won(1, END - 3 * DAY_MS));
    game.end(1, END - 3 * DAY_MS, END);
    expect(game.note()).toEqual({ rank: 1 });
    game.chests(won(1, END - 3 * DAY_MS), won(4));
    expect(game.note()).toEqual({ rank: 4 });
    game.chests(won(1, END - 3 * DAY_MS));
    game.end(80);
    expect(game.note()).toEqual({ rank: null });
  });

  it("sans coffre, la note ne dit pas de rang ; fermée, elle disparaît", () => {
    const game = play(false);
    expect(game.note()).toBeNull();
    game.end(80);
    expect(game.note()).toEqual({ rank: null });
    game.close();
    expect(game.note()).toBeNull();
  });
});
