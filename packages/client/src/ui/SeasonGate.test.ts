import type * as React from "react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PRELOAD_MS } from "../game/lazyPart";
import { mountLive } from "../game/liveHooks.fixture";
import { accountSheet } from "./LazyAccountSheet";
import { SeasonGate } from "./SeasonGate";

const season = vi.hoisted(() => ({ closed: false }));

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});
vi.mock("../App", () => ({ App: () => null }));
vi.mock("../game/season-close", () => ({ seasonClosed: () => season.closed }));

const state = {};
const nothing = (): void => undefined;
const props = {
  store: {
    subscribe: () => nothing,
    getState: () => state,
    start: () => nothing,
    isReady: () => true,
  },
} as unknown as ComponentProps<typeof SeasonGate>;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("la porte du jeu", () => {
  it.each([
    ["dans le jeu", false],
    ["saison close", true],
  ] as const)(
    "« Ma partie » est préparée en arrière-plan peu après l'ouverture (F-15) : %s",
    (_, closed) => {
      season.closed = closed;
      const asked = vi.spyOn(accountSheet, "start").mockResolvedValue();
      const gate = mountLive(SeasonGate, props);
      vi.advanceTimersByTime(PRELOAD_MS - 1);
      expect(asked).not.toHaveBeenCalled();
      gate.set({ ...props });
      vi.advanceTimersByTime(PRELOAD_MS);
      expect(asked).toHaveBeenCalledTimes(1);
    },
  );

  it("fermée avant, la page ne demande rien", () => {
    const asked = vi.spyOn(accountSheet, "start").mockResolvedValue();
    mountLive(SeasonGate, props).unmount();
    vi.advanceTimersByTime(PRELOAD_MS);
    expect(asked).not.toHaveBeenCalled();
  });
});
