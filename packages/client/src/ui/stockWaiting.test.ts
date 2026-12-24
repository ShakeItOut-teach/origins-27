import { createPlayer } from "@o27/core";
import type { GameEvent, PlayerState } from "@o27/core";
import type * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { boostsShownIn } from "../game/chestBoosts";
import { mountLive } from "../game/liveHooks.fixture";
import { NOTHING_SEEN, readSeen } from "../game/stock";
import { Stock } from "./Stock";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const base: PlayerState = { ...createPlayer(7, 0, 1000), tier: 8, chests: [], boosts: 0 };
const shelf = new Map<string, string>();
const storage = {
  getItem: (key: string) => shelf.get(key) ?? null,
  setItem: (key: string, value: string) => void shelf.set(key, value),
};

beforeEach(() => {
  shelf.clear();
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("window", {
    localStorage: storage,
    matchMedia: () => ({ matches: true }),
    setTimeout,
    clearTimeout,
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

type Tell = (events: readonly GameEvent[]) => void;
function events() {
  const tells = new Set<Tell>();
  return {
    onEvents: (tell: Tell) => {
      tells.add(tell);
      return () => void tells.delete(tell);
    },
    opened: (boosts: number) => {
      const event = { type: "heroChestOpened", boosts } as unknown as GameEvent;
      for (const tell of tells) tell([event]);
    },
  };
}

const props = (
  state: PlayerState,
  store: ReturnType<typeof events>,
  onFresh: (count: number) => void,
) => ({
  state,
  lang: "fr" as const,
  open: false,
  anchor: { current: null },
  store,
  onFresh,
  onOpenChest: () => undefined,
  onOrder: () => true,
  onClose: () => undefined,
});

describe("un coffre ouvert n'allume pas la Vacuole (ADR 0177)", () => {
  it("compte les accélérateurs que la scène vient de montrer, rien d'autre", () => {
    const list = [
      { type: "heroChestOpened", boosts: 3 },
      { type: "boostGained", count: 2 },
      { type: "heroChestOpened", boosts: 1 },
    ] as unknown as GameEvent[];
    expect(boostsShownIn(list)).toBe(4);
  });

  it("ceux du coffre sont déjà vus ; ceux venus d'ailleurs restent nouveaux", () => {
    const counts: number[] = [];
    const onFresh = (count: number): void => void counts.push(count);
    const store = events();
    const view = mountLive(Stock, props(base, store, onFresh));
    store.opened(3);
    view.set(props({ ...base, boosts: 3 }, store, onFresh));
    view.tree();
    expect(counts.at(-1)).toBe(0);
    expect(Math.max(...counts)).toBe(0);
    expect(readSeen(storage)).toEqual({ ...NOTHING_SEEN, boosts: 3 });
    view.set(props({ ...base, boosts: 5 }, store, onFresh));
    view.tree();
    expect(counts.at(-1)).toBe(2);
  });
});

describe("un coffre du stock porte son point sur « Ouvrir » (ADR 0177)", () => {
  it("tant qu'un coffre attend, et plus ensuite", () => {
    const html = (chests: PlayerState["chests"]): string =>
      renderToStaticMarkup(
        createElement(Stock, {
          ...props({ ...base, chests }, events(), () => undefined),
          open: true,
        }),
      );
    const chest = { kind: "league", at: 5, level: 1 } as PlayerState["chests"][number];
    expect(html([chest])).toContain('data-testid="stock-open-dot"');
    expect(html([])).not.toContain("stock-open-dot");
  });
});
