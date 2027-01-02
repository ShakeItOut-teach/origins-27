import { applyOrder, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeElement, guideScreen } from "../ui/guideScreen.fixture";
import { noteGesture } from "./gestures";
import { AGAIN_MS, useAgain } from "./guideAgain";
import type { AgainInput } from "./guideAgain";
import { mountLive } from "./liveHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<Record<string, unknown>>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks(real) };
});
vi.mock("./gestures", () => ({ noteGesture: vi.fn() }));

const born = createPlayer(7, 0, 1_000, { worldSeed: 27, slot: 4 });
const grown = { ...born, organelles: { ...born.organelles, mitochondrion: 1 } };
const rich = { ...born, resources: { ...born.resources, sugar: 50_000_000 } };

function play(state: PlayerState = born, paused = false) {
  const fake = guideScreen();
  const shown = vi.fn();
  const live = mountLive<AgainInput>(useAgain, { state, paused, shown });
  const after = (ms: number): boolean => {
    for (let gone = 0; gone < ms; gone += 1_000) {
      vi.advanceTimersByTime(Math.min(1_000, ms - gone));
      live.tree();
    }
    return live.tree() as boolean;
  };
  after(0);
  const set = (next: PlayerState, isPaused = paused): void => {
    live.set({ state: next, paused: isPaused, shown });
    live.tree();
  };
  return { screen: fake.shown, after, set, shown, unmount: live.unmount };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(noteGesture).mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("le guide se repropose une seule fois (ADR 0289)", () => {
  it("après une minute sans rien qui avance, comptée, et retenue aussitôt", () => {
    const { after, shown, unmount } = play();
    expect(after(AGAIN_MS - 1_000)).toBe(false);
    expect(after(1_000)).toBe(true);
    expect(shown).toHaveBeenCalledTimes(1);
    expect(vi.mocked(noteGesture).mock.calls).toEqual([["welcomeAgain"]]);
    after(10 * AGAIN_MS);
    expect(shown).toHaveBeenCalledTimes(1);
    unmount();
  });

  it("dès que quelque chose avance, la minute repart ; déjà proposé, il s'efface pour de bon", () => {
    const { after, set, unmount } = play();
    after(AGAIN_MS - 1_000);
    set(grown);
    expect(after(AGAIN_MS - 1_000)).toBe(false);
    expect(after(1_000)).toBe(true);
    set({ ...grown, tier: 1 });
    expect(after(1_000)).toBe(false);
    expect(after(5 * AGAIN_MS)).toBe(false);
    unmount();
  });

  it("les réserves qui montent toutes seules ne comptent pas comme avancer", () => {
    const { after, set, unmount } = play();
    after(AGAIN_MS - 1_000);
    set({ ...born, resources: { ...born.resources, sugar: 9_000_000 } });
    expect(after(1_000)).toBe(true);
    unmount();
  });

  it("un organite en chantier avance tout seul : rien n'est proposé", () => {
    const step = applyOrder(rich, { type: "build", organelle: "mitochondrion" }, rich.now);
    if (!step.ok) throw new Error(step.error);
    const { after, unmount } = play(step.state);
    expect(after(5 * AGAIN_MS)).toBe(false);
    unmount();
  });

  it("une page cachée, une fenêtre ouverte ou un écran occupé ne comptent pas", () => {
    const hidden = play();
    Object.assign(document, { hidden: true });
    expect(hidden.after(3 * AGAIN_MS)).toBe(false);
    hidden.unmount();
    const covered = play();
    covered.shown.mockClear();
    covered.screen.set(".veil", [new FakeElement()]);
    expect(covered.after(3 * AGAIN_MS)).toBe(false);
    covered.unmount();
    const paused = play(born, true);
    expect(paused.after(3 * AGAIN_MS)).toBe(false);
    paused.unmount();
  });

  it("le guide fini depuis longtemps, il n'a plus rien à montrer", () => {
    const { after, unmount } = play({ ...born, tier: 9 });
    expect(after(5 * AGAIN_MS)).toBe(false);
    unmount();
  });
});
