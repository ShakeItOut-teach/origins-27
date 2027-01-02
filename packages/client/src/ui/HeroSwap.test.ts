import type { PlayerState } from "@o27/core";
import type { HeroId, Order } from "@o27/data";
import type * as React from "react";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import * as gestures from "../game/gestures";
import { mountLive } from "../game/liveHooks.fixture";
import { LEADER, troopPlayer } from "../game/sorties.fixture";
import { HeroSwap } from "./HeroSwap";
import { walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const TAKEN: HeroId = "heros-tiktaalik";
const FREE: HeroId = "heros-dunkleosteus";
const one = { level: 1, stars: 0, experience: 0 };

function wearing(): PlayerState {
  const base = troopPlayer();
  const owned = { [LEADER]: one, [TAKEN]: one, [FREE]: one };
  const plans = base.marches.plans.map((plan, march) =>
    march === 1 ? { ...plan, hero: TAKEN } : plan,
  );
  const heroes = { ...base.heroes, owned, offense: null };
  return { ...base, heroes, marches: { custom: true, plans } };
}

interface Shown {
  readonly "data-testid"?: string;
  readonly onClick?: () => void;
}

function swapping() {
  const orders: Order[] = [];
  let ask: (order: Order) => boolean = () => false;
  const live = mountLive(HeroSwap, {
    ...{ state: wearing(), lang: "fr" as const, slot: "offense" as const },
    gesture: "heroPicked" as const,
    onOrder: (order: Order) => orders.push(order) > 0,
    children: (given: (order: Order) => boolean) => {
      ask = given;
      return null;
    },
  });
  const shown = (id: string) =>
    (walk(live.tree()) as ReactElement<Shown>[]).find(({ props }) => props["data-testid"] === id);
  const lead = (hero: HeroId): Order => ({ type: "assignHero", slot: "offense", hero });
  return { orders, shown, lead, ask: (hero: HeroId) => ask(lead(hero)) };
}

describe("prendre un héros qui sert déjà (ADR 0280)", () => {
  it("un héros d'une autre marche : l'avertissement d'abord, l'ordre à la confirmation", () => {
    const noted = vi.spyOn(gestures, "noteGesture").mockImplementation(() => undefined);
    const swap = swapping();
    expect(swap.ask(TAKEN)).toBe(false);
    expect(swap.orders).toEqual([]);
    expect(swap.shown("hero-swap")).toBeDefined();
    swap.shown("hero-swap-go")?.props.onClick?.();
    expect(swap.orders).toEqual([swap.lead(TAKEN)]);
    expect(noted.mock.calls).toEqual([["heroPicked"]]);
    expect(swap.shown("hero-swap")).toBeUndefined();
    noted.mockRestore();
  });

  it("un héros libre part tout de suite", () => {
    const swap = swapping();
    expect(swap.ask(FREE)).toBe(true);
    expect(swap.orders).toEqual([swap.lead(FREE)]);
    expect(swap.shown("hero-swap")).toBeUndefined();
  });
});
