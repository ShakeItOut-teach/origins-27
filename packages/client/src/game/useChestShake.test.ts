import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChestLoot } from "./chestLoot";
import { mountLive } from "./liveHooks.fixture";
import type { Live } from "./liveHooks.fixture";
import { readTokens } from "./tokenSheet.fixture";
import { useChestShake } from "./useChestShake";
import type { ChestShake } from "./useChestShake";

vi.mock("react", async (original) => {
  const real = await original<Record<string, unknown>>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks(real) };
});
vi.mock("./tokens", () => ({ tokenMs: (name: string) => readTokens().seconds(name) * 1000 }));

const LOOT: ChestLoot = { sugar: 1, bricks: 0, proteins: 0, energy: 0, boosts: 0 };
const SHAKE = readTokens().seconds("--dur-chest-shake") * 1000;
const three = () => ({ loot: LOOT, count: 3 });

let held: Live<object>;
const hook = () => held.tree() as ChestShake;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", { setTimeout, clearTimeout });
  held = mountLive(useChestShake as (props: object) => unknown, {});
});
afterEach(() => {
  held.unmount();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("le coffre champignon vibre, puis s'ouvre (ADR 0166)", () => {
  it("touché, il vibre sans rien ouvrir ; touché encore, il s'ouvre aussitôt, une fois", () => {
    const opener = vi.fn(() => ({ loot: LOOT, count: 1 }));
    hook().touch(opener, false);
    expect(hook()).toMatchObject({ shaking: true, loot: null });
    expect(opener).not.toHaveBeenCalled();
    hook().touch(opener, false);
    expect(hook()).toMatchObject({ shaking: false, loot: LOOT, all: null });
    hook().touch(opener, false);
    vi.advanceTimersByTime(SHAKE * 2);
    expect(opener).toHaveBeenCalledTimes(1);
  });

  it("touché une fois, le champignon s'ouvre seul après la vibration", () => {
    hook().touch(() => ({ loot: LOOT, count: 1 }), false);
    hook();
    vi.advanceTimersByTime(SHAKE - 1);
    expect(hook()).toMatchObject({ shaking: true, loot: null });
    vi.advanceTimersByTime(1);
    expect(hook()).toMatchObject({ shaking: false, loot: LOOT });
  });

  it("fermé pendant la vibration, il n'envoie aucun ordre", () => {
    const opener = vi.fn(() => ({ loot: LOOT, count: 1 }));
    hook().touch(opener, false);
    hook();
    held.unmount();
    vi.advanceTimersByTime(SHAKE * 2);
    expect(opener).not.toHaveBeenCalled();
  });

  it("« ouvrir les 3 » garde son compte pendant la vibration, même si on touche le coffre", () => {
    const one = vi.fn(() => ({ loot: LOOT, count: 1 }));
    hook().touch(three, true);
    hook().touch(one, false);
    expect(hook().all).toBe(3);
    expect(one).not.toHaveBeenCalled();
  });

  it("le coffre touché, puis « ouvrir les 3 » pendant la vibration : les 3 s'ouvrent", () => {
    const one = vi.fn(() => ({ loot: LOOT, count: 1 }));
    hook().touch(one, false);
    hook().touch(three, true);
    expect(hook()).toMatchObject({ loot: LOOT, all: 3 });
    vi.advanceTimersByTime(SHAKE * 2);
    expect(one).not.toHaveBeenCalled();
  });

  it("« ouvrir les 3 » dont un seul s'ouvre : le titre reste celui du coffre", () => {
    hook().touch(() => ({ loot: LOOT, count: 1 }), true);
    hook().touch(three, false);
    expect(hook()).toMatchObject({ loot: LOOT, all: null });
  });

  it("« réduire les animations » : il s'ouvre au premier toucher", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    hook().touch(() => ({ loot: LOOT, count: 1 }), false);
    expect(hook()).toMatchObject({ shaking: false, loot: LOOT });
  });

  it("un refus du moteur se dit, sans coffre vide", () => {
    const refuse = vi.fn(() => null);
    expect(hook().refused).toBe(false);
    hook().touch(refuse, false);
    hook().touch(refuse, false);
    expect(hook()).toMatchObject({ refused: true, loot: null, shaking: false });
    hook().touch(refuse, false);
    expect(refuse).toHaveBeenCalledTimes(1);
  });
});
