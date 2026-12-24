import { HERO_RARITIES } from "@o27/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { revealFor } from "../ui/reveals.fixture";
import { FIRST_STEP } from "./capsuleSteps";
import type { CapsuleSteps } from "./capsuleSteps";
import { noteGesture } from "./gestures";
import type { Reveal } from "./heroReveal";
import { readTokens } from "./tokenSheet.fixture";
import { cueMs, showMs, useCapsuleRun, waitMs } from "./useCapsuleRun";
import type { CapsuleRun } from "./useCapsuleRun";
import { forgetHooks, renderHeld } from "../ui/heldHooks.fixture";

vi.mock("react", async (original) => ({
  ...(await original<object>()),
  ...(await import("../ui/heldHooks.fixture")).heldHooks,
}));
vi.mock("./gestures", () => ({ noteGesture: vi.fn() }));
vi.mock("./tokens", () => ({ tokenMs: (name: string) => readTokens().seconds(name) * 1000 }));

const MYTHIC = revealFor("mythic", "new");
const ESSENCES = revealFor("rare", "cells");
const THREE = [MYTHIC, ESSENCES, revealFor("rare", "double")];
const onEnd = vi.fn();
const held = (reveals: readonly Reveal[]) =>
  renderHeld((given: readonly Reveal[]) => useCapsuleRun(given, onEnd), reveals) as CapsuleRun;
const run = () => held(THREE);
const at = (moment: CapsuleSteps["moment"], chain = false): CapsuleSteps => ({
  ...FIRST_STEP,
  moment,
  chain,
});

beforeEach(() => {
  forgetHooks();
  vi.mocked(noteGesture).mockClear();
  onEnd.mockClear();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("un toucher fait toujours avancer, même en pleine fête (ADR 0166)", () => {
  it("fermée, qui vibre, en fête, calme, puis la suivante", () => {
    const seen: string[] = [];
    for (let touch = 0; touch < 5; touch++) {
      const { steps, calm } = run();
      seen.push(`${String(steps.index)} ${steps.moment}${calm ? " calme" : ""}`);
      run().touch();
    }
    expect(seen).toEqual(["0 closed", "0 shaking", "0 open", "0 open calme", "1 shaking"]);
  });

  it("« suivante » n'attend pas la fin de la fête", () => {
    run().touch();
    run().touch();
    expect(run().calm).toBe(false);
    run().next();
    expect(run().steps).toMatchObject({ index: 1, moment: "shaking" });
  });

  it("des touchers très vite ne sautent aucune capsule et finissent au bilan", () => {
    const indexes = new Set<number>();
    for (let touch = 0; touch < 14; touch++) {
      if (run().steps.moment === "open" && !run().steps.done) indexes.add(run().steps.index);
      run().touch();
    }
    expect([...indexes]).toEqual([0, 1, 2]);
    expect(run().steps.done).toBe(true);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("« réduire les animations » : ouverte, elle est déjà calme", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    run().touch();
    run().touch();
    expect(run().calm).toBe(true);
  });

  it("chaque geste est compté : la capsule, la fête passée, la suite (C-17)", () => {
    run().touch();
    run().touch();
    run().touch();
    run().chain();
    expect(vi.mocked(noteGesture).mock.calls.map(([gesture]) => gesture)).toEqual([
      "heroCapsule",
      "heroPartySkip",
      "heroChain",
    ]);
  });

  it("des essences posées d'un toucher ne comptent pas comme une fête passée (C-17)", () => {
    const alone = () => held([ESSENCES]);
    for (let touch = 0; touch < 3; touch++) alone().touch();
    expect(alone().calm).toBe(true);
    expect(vi.mocked(noteGesture).mock.calls.map(([gesture]) => gesture)).toEqual(["heroCapsule"]);
  });
});

describe("un seul coffre est son propre bilan (ADR 0185)", () => {
  it.each(["next", "touch"] as const)(
    "posé, « Continuer » ou un toucher le ferme, sans écran de plus : %s",
    (how) => {
      const alone = () => held([ESSENCES]);
      for (let touch = 0; touch < 3; touch++) alone().touch();
      expect(alone().calm).toBe(true);
      expect(onEnd).not.toHaveBeenCalled();
      alone()[how]();
      expect(onEnd).toHaveBeenCalledTimes(1);
      expect(alone().steps.done).toBe(false);
    },
  );

  it("un toucher en pleine fête la pose, il ne ferme pas ; « Continuer » ferme et la compte passée", () => {
    const alone = () => held([MYTHIC]);
    for (let touch = 0; touch < 2; touch++) alone().touch();
    alone().touch();
    expect(onEnd).not.toHaveBeenCalled();
    forgetHooks();
    vi.mocked(noteGesture).mockClear();
    for (let touch = 0; touch < 2; touch++) alone().touch();
    alone().next();
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(vi.mocked(noteGesture).mock.calls).toEqual([["heroCapsule"], ["heroPartySkip"]]);
  });
});

describe("combien de temps chaque moment tient", () => {
  it("fermée, elle attend le joueur ; ouverte aussi, sauf à la suite", () => {
    expect(waitMs(at("closed"), MYTHIC, false)).toBeNull();
    expect(waitMs(at("open"), MYTHIC, false)).toBeNull();
    expect(waitMs({ ...at("open", true), done: true }, MYTHIC, false)).toBeNull();
  });

  it("elle vibre une demi-seconde au plus, et pas du tout sans animation", () => {
    expect(waitMs(at("shaking"), MYTHIC, false)).toBeGreaterThan(200);
    expect(waitMs(at("shaking"), MYTHIC, false)).toBeLessThanOrEqual(500);
    expect(waitMs(at("shaking"), MYTHIC, true)).toBe(0);
  });

  it("à la suite, des essences passent vite ; un Mythique a toute sa fête", () => {
    expect(waitMs(at("open", true), ESSENCES, false)).toBeLessThan(2500);
    expect(waitMs(at("open", true), MYTHIC, false)).toBeGreaterThan(showMs(MYTHIC));
    expect(waitMs(at("open", true), MYTHIC, true)).toBeLessThan(2000);
  });

  it("la fête dure plus à chaque rareté, les essences moins que toutes", () => {
    const lasts = [showMs(ESSENCES), ...HERO_RARITIES.map((one) => showMs(revealFor(one, "new")))];
    expect(lasts).toEqual([...lasts].sort((a, b) => a - b));
    expect(new Set(lasts).size).toBe(lasts.length);
  });

  it("le son du Mythique attend que le plancton soit réuni ; les autres, l’ouverture", () => {
    expect(cueMs(MYTHIC)).toBeGreaterThan(500);
    expect(cueMs(ESSENCES)).toBe(0);
    expect(cueMs(revealFor("legendary", "new"))).toBe(0);
  });
});
