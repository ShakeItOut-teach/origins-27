import type * as React from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TABS_MET_KEY, TABS_TOLD_KEY, runTabNew } from "../game/tabsMet";
import { TabNew } from "./TabNew";
import { forgetHooks, renderHeld } from "./heldHooks.fixture";

let mounting = false;
const leave: (() => void)[] = [];
vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  ...(await import("./heldHooks.fixture")).heldHooks,
  useEffect: (run: () => (() => void) | undefined) => {
    const stop = mounting ? run() : undefined;
    if (stop !== undefined) leave.push(stop);
  },
}));

const saved = new Map<string, string>();
const page = { hidden: false, cover: "", story: "6s" };

const html = (): string =>
  renderToStaticMarkup(renderHeld(TabNew, { lang: "fr", tab: "season" }) as ReactNode);
const unmount = (): void => {
  for (const stop of leave.splice(0)) stop();
};
const mount = (): string => {
  unmount();
  forgetHooks();
  mounting = true;
  const first = html();
  mounting = false;
  return first;
};
const shown = (): boolean => html().includes("Nouveau\u00a0: Saison");
const voice = (): string | undefined => /role="status">([^<]*)</u.exec(html())?.[1];
const wait = (ms: number): void => {
  vi.advanceTimersByTime(ms);
};

beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(page, { hidden: false, cover: "", story: "6s" });
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
    },
  });
  vi.stubGlobal("document", {
    documentElement: {},
    get hidden() {
      return page.hidden;
    },
    querySelector: (selector: string) => (selector.split(", ").includes(page.cover) ? {} : null),
  });
  vi.stubGlobal("getComputedStyle", () => ({
    getPropertyValue: (name: string) => (name === "--dur-story" ? page.story : ""),
  }));
});

afterEach(() => {
  unmount();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  saved.clear();
});

describe("l'annonce d'un onglet nouveau ne reste pas (ADR 0147)", () => {
  it("elle s'en va seule après le temps de la lire", () => {
    mount();
    wait(5750);
    expect(shown()).toBe(true);
    wait(250);
    expect(html()).toBe("");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("l'annonce dure le temps du jeton --dur-story", () => {
    page.story = "3s";
    mount();
    wait(2750);
    expect(shown()).toBe(true);
    wait(250);
    expect(html()).toBe("");
  });

  it("vue une seconde, elle ne revient pas au rechargement ; les onglets vus ne bougent pas", () => {
    mount();
    wait(1000);
    expect(saved.get(TABS_TOLD_KEY)).toBe('["season"]');
    expect(saved.has(TABS_MET_KEY)).toBe(false);
    expect(mount()).toBe("");
  });

  it.each([".veil", '[role="menu"]', "[data-tuto-know]", ".strike"])(
    "couverte par %s, son temps ne s'écoule pas",
    (over) => {
      page.cover = over;
      mount();
      wait(60_000);
      expect(shown()).toBe(true);
      expect(saved.size).toBe(0);
      page.cover = "";
      wait(6000);
      expect(html()).toBe("");
    },
  );

  it("page cachée, son temps ne s'écoule pas", () => {
    page.hidden = true;
    mount();
    wait(60_000);
    expect(shown()).toBe(true);
    expect(saved.size).toBe(0);
    page.hidden = false;
    wait(5750);
    expect(shown()).toBe(true);
    wait(250);
    expect(html()).toBe("");
  });

  it("découverte juste avant un tour, elle n'est pas encore retenue", () => {
    page.cover = ".veil";
    mount();
    wait(950);
    page.cover = "";
    wait(500);
    expect(saved.size).toBe(0);
    wait(500);
    expect(saved.get(TABS_TOLD_KEY)).toBe('["season"]');
  });

  it("couverte, la voix se tait ; découverte, elle dit l'onglet une fois", () => {
    page.cover = ".veil";
    expect(mount()).toMatch(/<p [^>]*aria-hidden="true"[^>]*data-testid="tab-new"/u);
    expect(voice()).toBe("");
    wait(60_000);
    expect(voice()).toBe("");
    page.cover = "";
    wait(250);
    expect(voice()).toBe("Nouveau\u00a0: Saison");
    page.cover = ".veil";
    wait(1000);
    page.cover = "";
    wait(1000);
    expect(voice()).toBe("Nouveau\u00a0: Saison");
    expect(html().match(/role="status"/gu)).toHaveLength(1);
    const seen = vi.fn();
    leave.push(runTabNew(null, "season", seen, vi.fn()));
    wait(3000);
    expect(seen).toHaveBeenCalledOnce();
  });

  it("son onglet ouvert, plus rien ne court", () => {
    mount();
    unmount();
    wait(60_000);
    expect(shown()).toBe(true);
    expect(saved.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });
});
