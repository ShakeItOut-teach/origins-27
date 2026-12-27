import { createPlayer, BOOST_MS } from "@o27/core";
import type { GameEvent, PlayerState } from "@o27/core";
import type * as React from "react";
import { createElement } from "react";
import type { ReactNode } from "react";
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

const base: PlayerState = { ...createPlayer(7, 0, 1000), tier: 8, chests: [], boostMs: 0 };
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
    tell: (event: unknown) => {
      for (const tell of tells) tell([event as GameEvent]);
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
      { type: "rewardOpened", auto: false, loot: { boosts: 5 } },
      { type: "rewardOpened", auto: true, loot: { boosts: 7 } },
    ] as unknown as GameEvent[];
    expect(boostsShownIn(list)).toBe(9);
  });

  it("ceux du coffre sont déjà vus ; ceux venus d'ailleurs restent nouveaux", () => {
    const counts: number[] = [];
    const onFresh = (count: number): void => void counts.push(count);
    const store = events();
    const view = mountLive(Stock, props(base, store, onFresh));
    store.tell({ type: "heroChestOpened", boosts: 3 });
    view.set(props({ ...base, boostMs: 3 * BOOST_MS }, store, onFresh));
    view.tree();
    expect(counts.at(-1)).toBe(0);
    expect(Math.max(...counts)).toBe(0);
    expect(readSeen(storage)).toEqual({ ...NOTHING_SEEN, boosts: 3 });
    view.set(props({ ...base, boostMs: 5 * BOOST_MS }, store, onFresh));
    view.tree();
    expect(counts.at(-1)).toBe(2);
  });

  it("un coffre du stock ouvert n'allume pas la Vacuole", () => {
    const visit = (auto: boolean): number => {
      const counts: number[] = [];
      const onFresh = (count: number): void => void counts.push(count);
      const store = events();
      const open = (state: PlayerState) => ({ ...props(state, store, onFresh), open: true });
      const view = mountLive(Stock, open(base));
      store.tell({ type: "rewardOpened", auto, loot: { boosts: 10 } });
      view.set(open({ ...base, boostMs: 10 * BOOST_MS }));
      view.tree();
      view.unmount();
      shelf.clear();
      return Math.max(...counts);
    };
    expect(visit(false)).toBe(0);
    expect(visit(true)).toBe(10);
  });

  it("ce qui arrive page ouverte est marqué dans la page et n'allume pas l'onglet pour de bon", () => {
    const counts: number[] = [];
    const onFresh = (count: number): void => void counts.push(count);
    const store = events();
    const open = (state: PlayerState) => ({ ...props(state, store, onFresh), open: true });
    const view = mountLive(Stock, open(base));
    const news = (): number =>
      renderToStaticMarkup(createElement("div", null, view.tree() as ReactNode)).split(
        'aria-label="Nouveau"',
      ).length - 1;
    expect(news()).toBe(0);
    view.set(open({ ...base, boostMs: BOOST_MS }));
    expect(news()).toBe(1);
    expect(counts.at(-1)).toBe(0);
    const chest = { kind: "league", at: 5, level: 1 } as PlayerState["chests"][number];
    view.set(open({ ...base, boostMs: BOOST_MS, chests: [chest] }));
    expect(news()).toBe(2);
    expect(counts.at(-1)).toBe(0);
    expect(readSeen(storage)).toMatchObject({ boosts: 1, chests: ["league-5-1"] });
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
