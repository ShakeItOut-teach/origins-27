import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChestLoot } from "./chestLoot";
import { useChestShake } from "./useChestShake";
import { forgetHooks, renderHeld } from "../ui/heldHooks.fixture";

vi.mock("react", async (original) => ({
  ...(await original<object>()),
  ...(await import("../ui/heldHooks.fixture")).heldHooks,
}));

const LOOT: ChestLoot = { sugar: 1, bricks: 0, proteins: 0, energy: 0, boosts: 0 };
const refused = vi.fn();
const hook = () => renderHeld(useChestShake, refused) as ReturnType<typeof useChestShake>;

beforeEach(() => {
  forgetHooks();
  refused.mockClear();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("le coffre champignon vibre, puis s'ouvre (ADR 0166)", () => {
  it("touché, il vibre sans rien ouvrir ; touché encore, il s'ouvre aussitôt, une fois", () => {
    const opener = vi.fn(() => LOOT);
    hook().touch(opener, null);
    expect(hook()).toMatchObject({ shaking: true, loot: null });
    expect(opener).not.toHaveBeenCalled();
    hook().touch(opener, null);
    expect(hook()).toMatchObject({ shaking: false, loot: LOOT });
    hook().touch(opener, null);
    expect(opener).toHaveBeenCalledTimes(1);
  });

  it("« ouvrir les 3 » garde son compte pendant la vibration, même si on touche le coffre", () => {
    const one = vi.fn(() => LOOT);
    hook().touch(() => LOOT, 3);
    hook().touch(one, null);
    expect(hook().all).toBe(3);
    expect(one).not.toHaveBeenCalled();
  });

  it("« réduire les animations » : il s'ouvre au premier toucher", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    hook().touch(() => LOOT, null);
    expect(hook()).toMatchObject({ shaking: false, loot: LOOT });
  });

  it("un refus du moteur ferme la scène, sans coffre vide", () => {
    hook().touch(() => null, null);
    hook().touch(() => null, null);
    expect(refused).toHaveBeenCalledTimes(1);
    expect(hook().loot).toBeNull();
  });
});
