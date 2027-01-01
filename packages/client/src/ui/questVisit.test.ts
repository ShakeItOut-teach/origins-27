import { applyOrder, createPlayer, drawQuests } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import type * as React from "react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChestLoot } from "../game/chestLoot";
import type { HeroView } from "../game/heroView";
import { mountLive } from "../game/liveHooks.fixture";
import { createQuestTrip } from "../game/questTrip";
import type * as Trips from "../game/questTrip";
import { CapsuleOpening } from "./CapsuleOpening";
import { propsOf, walk } from "./heldHooks.fixture";
import { HeroesView } from "./HeroesView";
import { QuestTripNote } from "./QuestTripNote";

const shared = vi.hoisted((): { trip: Trips.QuestTrip | null } => ({ trip: null }));

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});
vi.mock("../game/questTrip", async (original) => ({
  ...(await original<typeof Trips>()),
  questTrip: () => shared.trip,
}));

const born = createPlayer(7, 0, 1000);
const base = {
  ...born,
  tier: 8,
  organelles: { ...born.organelles, symbiosome: 1 },
  heroes: { ...born.heroes, chests: 0, arrival: 0 },
};
const daily = drawQuests(base, 0);
const challenge = daily.items.findIndex((quest) => quest.challenge);
const tasks = daily.items.flatMap((quest, index) => (quest.challenge ? [] : [index]));
const [first = -1, second = -1, last = -1] = tasks;
const ready: PlayerState = {
  ...base,
  quests: {
    ...daily,
    items: daily.items.map((quest) => ({ ...quest, progress: quest.target })),
  },
};

const chestOf = () => ({
  getBoundingClientRect: () => ({ top: 900, bottom: 944, left: 0, right: 300 }),
  scrollIntoView: vi.fn(),
  focus: vi.fn(),
});
const chest = chestOf();
const challengeChest = chestOf();
const seek = vi.fn((selector: string) => {
  if (selector === `[data-testid="claim-${String(challenge)}"]`) return challengeChest;
  return selector.startsWith('[data-testid="claim-') || selector.includes('^="claim-')
    ? chest
    : null;
});
const root = { querySelector: seek, querySelectorAll: () => [], focus: vi.fn() };

function visit(view: HeroView = "chests") {
  const box = { state: ready };
  const props = {
    state: ready,
    lang: "fr" as const,
    view,
    send: (order: Order) => {
      const result = applyOrder(box.state, order, box.state.now);
      if (result.ok) box.state = result.state;
      return result;
    },
    onView: () => undefined,
    onScene: () => undefined,
    isHeld: false,
  };
  const live = mountLive(HeroesView, props, (tree) => {
    const [top] = walk(tree) as ReactElement<{ ref?: { current: unknown } }>[];
    if (top?.props.ref) top.props.ref.current = root;
  });
  const claim = (index: number): void => {
    const home = (
      walk(live.tree()) as ReactElement<{ onClaim?: (index: number) => ChestLoot | null }>[]
    ).find((one) => one.props.onClaim);
    home?.props.onClaim?.(index);
  };
  const close = (): void => {
    propsOf(live.tree(), CapsuleOpening)?.onClose();
  };
  return { live, props, claim, close, note: () => propsOf(live.tree(), QuestTripNote) };
}

describe("mené à la page des coffres (ADR 0239)", () => {
  let trip = createQuestTrip(null);
  beforeEach(() => {
    vi.stubGlobal("window", { innerHeight: 700 });
    vi.stubGlobal("document", { querySelectorAll: () => [] });
    trip = createQuestTrip(null);
    shared.trip = trip;
    chest.scrollIntoView.mockClear();
    chest.focus.mockClear();
    challengeChest.focus.mockClear();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("le coffre de la quête vient à l'écran et prend le focus, sans être pris à la place du joueur", () => {
    trip.lead(ready);
    const { note } = visit();
    expect(chest.scrollIntoView).toHaveBeenCalledWith({ block: "center" });
    expect(chest.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(trip.get().opened).toBe(0);
    expect(note()).toBeNull();
  });

  it("un ancien coffre laissé attend encore : c'est celui de la quête qui vient de finir qui est visé", () => {
    const items = ready.quests?.items.map((quest) =>
      quest.challenge ? { ...quest, progress: 0 } : quest,
    );
    trip.seen({ ...ready, quests: { ...daily, items: items ?? [] } });
    trip.lead(ready);
    visit();
    expect(challengeChest.scrollIntoView).toHaveBeenCalledWith({ block: "center" });
    expect(challengeChest.focus).toHaveBeenCalledTimes(1);
    expect(chest.focus).not.toHaveBeenCalled();
  });

  it("un combat qui attend retient l'explication du troisième coffre", () => {
    trip.lead(ready);
    trip.took();
    trip.took();
    const { live, props, claim, close, note } = visit();
    claim(first);
    live.set({ ...props, isHeld: true });
    close();
    expect(note()?.isHeld).toBe(true);
    live.set(props);
    expect(note()?.isHeld).toBe(false);
  });

  it("venu de lui-même, le joueur garde son focus", () => {
    visit();
    expect(chest.focus).not.toHaveBeenCalled();
  });

  it("depuis la collection, le coffre est montré quand la page des coffres revient", () => {
    trip.lead(ready);
    const { live, props } = visit("collection");
    expect(chest.focus).not.toHaveBeenCalled();
    live.set({ ...props, view: "chests" });
    expect(chest.focus).toHaveBeenCalledTimes(1);
  });

  it("le troisième coffre pris explique la règle, une fois sa scène refermée", () => {
    trip.lead(ready);
    const { claim, close, note } = visit();
    for (const index of [first, second]) {
      claim(index);
      close();
      expect(note()).toBeNull();
    }
    claim(last);
    expect(note()).toBeNull();
    close();
    expect(note()?.lang).toBe("fr");
    note()?.onClose();
    expect(note()).toBeNull();
  });

  it("un défi compte aussi, sans scène à attendre", () => {
    trip.lead(ready);
    trip.took();
    trip.took();
    const { claim, note } = visit();
    claim(challenge);
    expect(note()).not.toBeNull();
  });

  it("un coffre refusé ne compte pas", () => {
    trip.lead(ready);
    const { claim, close } = visit();
    claim(first);
    close();
    claim(first);
    expect(trip.get().opened).toBe(1);
  });

  it("un joueur venu de lui-même peut prendre dix coffres sans explication", () => {
    const { claim, close, note } = visit();
    for (const index of [...tasks, challenge]) {
      claim(index);
      close();
    }
    expect(note()).toBeNull();
    expect(trip.get().opened).toBe(0);
  });
});
