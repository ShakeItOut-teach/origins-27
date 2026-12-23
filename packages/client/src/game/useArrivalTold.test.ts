import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type * as React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TABS_MET_KEY, TABS_TOLD_KEY } from "./tabsMet";
import type { Place, Tab } from "./tabs";
import { useArrival } from "./useArrival";
import type { ArrivalInput, ArrivalView } from "./useArrival";
import { forgetHooks, renderHeld } from "../ui/heldHooks.fixture";

vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  ...(await import("../ui/heldHooks.fixture")).heldHooks,
  useEffect: (run: () => void) => {
    run();
  },
}));

const born = createPlayer(1, 1_800_000_000_000, 1_800_000_000_000, { worldSeed: 10, slot: 4 });
const opened = {
  ...born,
  counters: { ...born.counters, harvests: 1 },
  heroes: { ...born.heroes, arrival: born.heroes.arrival - 1 },
};
const BEFORE: readonly Tab[] = ["cell", "map", "heroes", "more"];
const AFTER: readonly Tab[] = ["cell", "map", "heroes", "stories", "more"];

const saved = new Map<string, string>();
const getItem = vi.fn((key: string) => saved.get(key) ?? null);

const SLIDE: Place = { tab: "cell", rubric: "slide" };
const input = (open: readonly Tab[], state: PlayerState, here: Place): ArrivalInput => ({
  state,
  store: { send: () => ({ ok: true, state: opened, events: [] }), isReady: () => true },
  open,
  here,
  hue: 0,
  go: () => undefined,
  clock: () => 0,
});
const render = (
  open: readonly Tab[],
  state: PlayerState = opened,
  here: Place = SLIDE,
): ArrivalView => {
  for (let turn = 0; turn < 3; turn++) renderHeld(useArrival, input(open, state, here));
  return renderHeld(useArrival, input(open, state, here)) as ArrivalView;
};
const toldReads = (): number => getItem.mock.calls.filter(([key]) => key === TABS_TOLD_KEY).length;

beforeEach(() => {
  forgetHooks();
  saved.set(TABS_MET_KEY, '["heroes","cell","map"]');
  vi.stubGlobal("window", {
    localStorage: { getItem, setItem: (key: string, value: string) => saved.set(key, value) },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  saved.clear();
  getItem.mockClear();
});

it("Plus, annoncé pendant la partie et jamais ouvert, fait attendre Récits qui s'ouvre", () => {
  const first = render(BEFORE);
  expect(first.fresh).toBe("more");
  saved.set(TABS_TOLD_KEY, '["more"]');
  const next = render(AFTER);
  expect(next.fresh).toBe("more");
  expect(next.bar(null)).toEqual(BEFORE);
});

it("Plus ouvert, Récits qui attendait se présente", () => {
  saved.set(TABS_TOLD_KEY, '["more"]');
  expect(render(AFTER).fresh).toBe("more");
  const next = render(AFTER, opened, { tab: "more", rubric: "hub" });
  expect(next.fresh).toBe("stories");
  expect(next.bar(null)).toEqual(AFTER);
});

it("Carte et Récits déjà visités restent dans la barre, Plus annoncé et jamais ouvert", () => {
  saved.set(TABS_MET_KEY, '["heroes","cell","map","stories"]');
  saved.set(TABS_TOLD_KEY, '["more"]');
  const view = render(AFTER);
  expect(view.fresh).toBe("more");
  expect(view.bar(null)).toEqual(AFTER);
});

it("une partie neuve, sous l'arrivée : les Héros sont là, sans être annoncés", () => {
  saved.clear();
  const view = render(["cell", "heroes"], born);
  expect(view.covered).toBe(true);
  expect(view.bar(null)).toContain("heroes");
  expect(view.fresh).toBeNull();
});

it("la liste des onglets annoncés ne se relit pas à chaque rendu", () => {
  render(BEFORE);
  const before = toldReads();
  render(BEFORE);
  render(BEFORE);
  expect(toldReads()).toBe(before);
});
