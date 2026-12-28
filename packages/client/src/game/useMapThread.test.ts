import type * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "./liveHooks.fixture";
import { MAP_MEMORY_KEY } from "./mapMemory";
import { useMapThread } from "./useMapThread";
import type { MapThread } from "./useMapThread";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

const GAME = 7;
let kept = new Map<string, string>();

beforeEach(() => {
  kept = new Map([[MAP_MEMORY_KEY, JSON.stringify({ zone: 1, world: true, game: GAME })]]);
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

interface Seen {
  readonly zone: number;
  readonly isHeld: boolean;
}

describe("la fête d'une remontée attend la réponse du serveur (ADR 0243)", () => {
  it("prévue puis refusée, elle ne se fête pas ; la vraie se fête ensuite", () => {
    const live = mountLive(
      ({ zone, isHeld }: Seen) => useMapThread({ zone, seed: GAME }, true, isHeld),
      { zone: 1, isHeld: false },
    );
    const moment = () => (live.tree() as MapThread).moment;
    const before = kept.get(MAP_MEMORY_KEY);
    live.set({ zone: 2, isHeld: true });
    expect(moment()).toBeNull();
    live.set({ zone: 1, isHeld: false });
    expect(moment()).toBeNull();
    expect(kept.get(MAP_MEMORY_KEY)).toBe(before);
    live.set({ zone: 2, isHeld: true });
    live.set({ zone: 2, isHeld: false });
    expect(moment()).toEqual({ type: "ascent", from: 1, to: 2 });
  });
});
