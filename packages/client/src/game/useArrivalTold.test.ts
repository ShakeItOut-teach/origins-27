import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type * as React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TABS_MET_KEY, TABS_MET_V1_KEY, TABS_TOLD_KEY } from "./tabsMet";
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
const BEFORE: readonly Tab[] = ["cell", "evolve", "map", "season"];
const AFTER: readonly Tab[] = ["cell", "evolve", "map", "stories", "season"];

const saved = new Map<string, string>();
const getItem = vi.fn((key: string) => saved.get(key) ?? null);

const SLIDE: Place = { tab: "cell", rubric: "slide" };
const input = (open: readonly Tab[], state: PlayerState, here: Place): ArrivalInput => ({
  state,
  store: { send: () => ({ ok: true, state: opened, events: [] }), isReady: () => true },
  guide: { on: false, tabs: [] },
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
  saved.set(TABS_MET_KEY, '["cell","evolve","map"]');
  vi.stubGlobal("window", {
    localStorage: { getItem, setItem: (key: string, value: string) => saved.set(key, value) },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  saved.clear();
  getItem.mockClear();
});

it("Saison, annoncé pendant la partie et jamais ouvert, fait attendre Récits qui s'ouvre", () => {
  const first = render(BEFORE);
  expect(first.fresh).toBe("season");
  saved.set(TABS_TOLD_KEY, '["season"]');
  const next = render(AFTER);
  expect(next.fresh).toBe("season");
  expect(next.bar(null)).toEqual(BEFORE);
});

it("Saison ouvert, Récits qui attendait se présente", () => {
  saved.set(TABS_TOLD_KEY, '["season"]');
  expect(render(AFTER).fresh).toBe("season");
  const next = render(AFTER, opened, { tab: "season", rubric: "power" });
  expect(next.fresh).toBe("stories");
  expect(next.bar(null)).toEqual(AFTER);
});

it("Carte et Récits déjà visités restent dans la barre, Saison annoncé et jamais ouvert", () => {
  saved.set(TABS_MET_KEY, '["cell","evolve","map","stories"]');
  saved.set(TABS_TOLD_KEY, '["season"]');
  const view = render(AFTER);
  expect(view.fresh).toBe("season");
  expect(view.bar(null)).toEqual(AFTER);
});

it("une partie neuve, sous l'arrivée : la cellule est là, sans être annoncée", () => {
  saved.clear();
  const view = render(["cell"], born);
  expect(view.covered).toBe(true);
  expect(view.bar(null)).toEqual(["cell"]);
  expect(view.fresh).toBeNull();
});

it("une partie pas encore née n'écrit aucun onglet vu", () => {
  saved.clear();
  render(["cell"], born);
  expect(saved.has(TABS_MET_KEY)).toBe(false);
  forgetHooks();
  const view = render(["cell", "evolve", "map"]);
  expect(view.fresh).toBeNull();
  expect(view.bar(null)).toEqual(["cell", "evolve", "map"]);
});

it("un joueur d'avant qui avait ouvert Plus ne voit rien s'annoncer, même après un rechargement", () => {
  saved.clear();
  saved.set(TABS_MET_V1_KEY, '["heroes","cell","map","more"]');
  expect(render(["cell", "evolve", "map"]).fresh).toBeNull();
  expect(saved.get(TABS_MET_KEY)).toBe('["cell","evolve","map"]');
  forgetHooks();
  expect(render(["cell", "evolve", "map", "stories"]).fresh).toBe("stories");
});

it("la liste des onglets annoncés ne se relit pas à chaque rendu", () => {
  render(BEFORE);
  const before = toldReads();
  render(BEFORE);
  render(BEFORE);
  expect(toldReads()).toBe(before);
});
