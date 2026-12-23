import type * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TABS_MET_KEY, TABS_TOLD_KEY, TAB_NEW_SECONDS } from "../game/tabsMet";
import { TabNew } from "./TabNew";

const set = vi.fn();
const leave: (() => void)[] = [];
vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  useState: (first: () => unknown) => [first(), set],
  useEffect: (run: () => (() => void) | undefined) => {
    const stop = run();
    if (stop !== undefined) leave.push(stop);
  },
}));

const saved = new Map<string, string>();
let cover: string | null = null;
const show = (): ReturnType<typeof TabNew> => TabNew({ lang: "fr", tab: "more" });

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
    },
  });
  vi.stubGlobal("document", {
    querySelector: (selector: string) =>
      cover !== null && selector.split(", ").includes(cover) ? {} : null,
  });
});

afterEach(() => {
  for (const stop of leave.splice(0)) stop();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  saved.clear();
  set.mockClear();
  cover = null;
});

describe("l'annonce d'un onglet nouveau ne reste pas (ADR 0147)", () => {
  it("elle s'en va seule après le temps de la lire", () => {
    expect(show()).not.toBeNull();
    vi.advanceTimersByTime((TAB_NEW_SECONDS - 1) * 1000);
    expect(set).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(set).toHaveBeenCalledExactlyOnceWith(false);
    vi.advanceTimersByTime(60_000);
    expect(set).toHaveBeenCalledOnce();
  });

  it("vue une seconde, elle ne revient pas au rechargement ; les onglets vus ne bougent pas", () => {
    show();
    vi.advanceTimersByTime(1000);
    expect(saved.get(TABS_TOLD_KEY)).toBe('["more"]');
    expect(saved.has(TABS_MET_KEY)).toBe(false);
    expect(show()).toBeNull();
  });

  it.each([".veil", "[data-tuto-know]", ".arrival-veil"])(
    "couverte par %s, son temps ne s'écoule pas",
    (over) => {
      cover = over;
      show();
      vi.advanceTimersByTime(60_000);
      expect(set).not.toHaveBeenCalled();
      expect(saved.size).toBe(0);
      cover = null;
      vi.advanceTimersByTime(TAB_NEW_SECONDS * 1000);
      expect(set).toHaveBeenCalledExactlyOnceWith(false);
    },
  );

  it("son onglet ouvert, plus rien ne court", () => {
    show();
    for (const stop of leave.splice(0)) stop();
    vi.advanceTimersByTime(60_000);
    expect(set).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});
