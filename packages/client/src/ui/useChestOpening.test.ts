import { createPlayer, seasonDay } from "@o27/core";
import type { Alliance, PlayerState } from "@o27/core";
import { ALLIANCE_TECH_IDS } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import type { GameStore } from "../game/store";
import { useChestOpening } from "./useChestOpening";

const start = vi.hoisted(() => vi.fn(() => Promise.resolve()));

vi.mock("react", async (original) => {
  const real = await original<Record<string, unknown>>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks(real) };
});
vi.mock("../game/lazyPart", () => ({
  createPart: () => ({ start, read: () => ({ status: "waiting" }), subscribe: () => () => null }),
}));

const store = { onEvents: () => () => undefined } as unknown as GameStore;
const base: PlayerState = { ...createPlayer(7, 0, 1000), chests: [] };
const alliance: Alliance = {
  banner: "aby",
  freeUntil: 0,
  points: 0,
  credits: 0,
  day: seasonDay(base, base.now),
  donations: 0,
  donationCredits: 0,
  helped: 0,
  gift: false,
  tech: Object.fromEntries(ALLIANCE_TECH_IDS.map((id) => [id, 0])) as Alliance["tech"],
  recommended: null,
  syncedAt: 0,
};

function starts(state: PlayerState): number {
  start.mockClear();
  mountLive((one: PlayerState) => useChestOpening(store, one, "fr"), state).unmount();
  return start.mock.calls.length;
}

describe("la scène du champignon se charge quand quelque chose est à ouvrir (F-15, ADR 0166)", () => {
  it("le cadeau du jour à prendre précharge la scène", () => {
    expect(starts({ ...base, alliance })).toBe(1);
  });

  it("sans alliance, ou le cadeau pris, rien ne se charge", () => {
    expect(starts({ ...base, alliance: null })).toBe(0);
    expect(starts({ ...base, alliance: { ...alliance, gift: true } })).toBe(0);
  });
});
