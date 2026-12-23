import type * as React from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TabBar } from "./TabBar";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { mountLive } from "../game/liveHooks.fixture";
import { refocus } from "../game/refocus";
import { SYMBIOSOME } from "../game/tutorialMarks";
import { walk } from "./heldHooks.fixture";
import type { Tab, Waiting } from "../game/tabs";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

vi.mock("../game/refocus", () => ({ refocus: vi.fn() }));

const bar = (tabs: readonly Tab[], shown = true, waiting: Partial<Record<Tab, Waiting>> = {}) => ({
  ...{ lang: "fr" as const, shown, tabs, current: "cell" as const, waiting },
  onPick: (): void => undefined,
});

const render = (tabs: readonly Tab[], fresh: Tab | null, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(createElement(TabBar, { ...bar(tabs), lang, fresh }));

/** Les onglets qui apparaissent un à un (ADR 0147). */
describe("l'onglet nouveau", () => {
  it("est annoncé une fois et lu à voix haute, sans filet sur l'onglet (G-46)", () => {
    const html = render(["cell", "evolve"], "evolve");
    expect(html).toContain('data-testid="tab-new"');
    expect(html).toContain('role="status"');
    expect(html).toContain("Nouveau\u00a0: Évoluer");
    expect(html).not.toContain("is-new");
    expect(render(["cell", "evolve"], "evolve", "en")).toContain("New: Evolve");
  });

  it("vient après les onglets : sur un écran large, ils ne bougent pas quand elle s'en va", () => {
    const html = render(["cell", "evolve"], "evolve");
    expect(html.indexOf('data-testid="tab-new"')).toBeGreaterThan(
      html.indexOf('data-testid="tab-evolve"'),
    );
  });

  it("aucun onglet nouveau : pas d'annonce", () => {
    expect(render(["cell", "evolve"], null)).not.toContain("tab-new");
  });
});

describe("la barre cachée, au tout début, sur la cellule (ADR 0172)", () => {
  const kept = new Map<string, string>();
  const storage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => {
      kept.set(key, value);
    },
  };
  const keys: ((event: unknown) => void)[] = [];
  const clicked: string[] = [];

  beforeEach(() => {
    kept.clear();
    keys.length = 0;
    clicked.length = 0;
    countGesturesOn(storage);
    const button = { disabled: false, click: () => clicked.push("build") };
    vi.stubGlobal("HTMLElement", Object);
    vi.stubGlobal("window", {
      addEventListener: (_: string, listener: (event: unknown) => void) => keys.push(listener),
      removeEventListener: () => undefined,
    });
    vi.stubGlobal("document", {
      querySelectorAll: () => [{ contains: () => true, querySelectorAll: () => [button] }],
    });
  });

  afterEach(() => {
    countGesturesOn(null);
    vi.unstubAllGlobals();
  });

  it("sans barre à l'écran, Entrée touche encore le bouton principal de la fiche", () => {
    const view = mountLive(TabBar, bar(["cell"], false));
    expect(view.tree()).toBeNull();
    const target = { tagName: "DIV", isContentEditable: false };
    for (const key of keys) key({ key: "Enter", target, preventDefault: () => undefined });
    expect(clicked).toEqual(["build"]);
  });

  it("le seul onglet touché rend le focus au Symbiosome", () => {
    const touchCell = (tabs: readonly Tab[]): void => {
      const tree = mountLive(TabBar, bar(tabs)).tree();
      const found = walk(tree).find(
        (one) => (one.props as Record<string, unknown>)["data-testid"] === "tab-cell",
      );
      (found?.props as { readonly onClick: () => void }).onClick();
    };
    touchCell(["cell", "evolve"]);
    expect(refocus).not.toHaveBeenCalled();
    touchCell(["cell"]);
    expect(refocus).toHaveBeenCalledWith(SYMBIOSOME, { preventScroll: true });
  });

  it("la même file à l'arrêt compte une seule vue, et une éteinte même lancée depuis la lame", () => {
    const idle = { cell: { count: 1, tone: "alert", idle: 1 } } as const;
    const never = mountLive(TabBar, bar(["cell"], false, idle));
    never.set(bar(["cell"], false));
    expect(pendingGestures(storage)).toEqual({});
    const view = mountLive(TabBar, bar(["cell"], true, idle));
    for (const shown of [false, true, false]) view.set(bar(["cell"], shown, idle));
    expect(pendingGestures(storage)).toEqual({ queueIdleSeen: 1 });
    view.set(bar(["cell"], false));
    expect(pendingGestures(storage)).toEqual({ queueIdleSeen: 1, queueIdleFix: 1 });
  });
});
