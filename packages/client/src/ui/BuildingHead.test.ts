import { BOOST_MS } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order, OrganelleId } from "@o27/data";
import { createElement } from "react";
import type * as React from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { mountLive } from "../game/liveHooks.fixture";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";
import { gravureUrl } from "../game/slideGravure";
import { elementTier } from "../game/unlock";
import { BuildingHead } from "./BuildingHead";
import { buildingPages, housed, pagePlayer as player, tabPage } from "./buildingPages.fixture";
import { propsOf, walk } from "./heldHooks.fixture";
import { LevelHead } from "./LevelHead";
import type * as OnDemandViews from "./OnDemandViews";
import { SheetWorks } from "./SlideParts";
import type * as SlideParts from "./SlideParts";

vi.mock("./SlideParts", async (original) => ({
  ...(await original<typeof SlideParts>()),
  ...(await import("./SheetLegend")),
  ...(await import("./SheetWorks")),
}));

vi.mock("./OnDemandViews", async (original) => ({
  ...(await original<typeof OnDemandViews>()),
  ...(await import("./DefenseView")),
  ...(await import("./HeroesView")),
  ...(await import("./ResearchView")),
  ...(await import("./AllianceSheet")),
}));

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

afterEach(() => {
  vi.unstubAllGlobals();
  countGesturesOn(null);
});

const head = (state: PlayerState, id: OrganelleId): string =>
  renderToStaticMarkup(createElement(BuildingHead, { state, id, lang: "fr", onOrder: () => true }));

describe("la tête d'un bâtiment sur sa page", () => {
  it("dit son icône, son nom et son niveau, et porte le bouton de niveau lui-même", () => {
    const html = head(player(), "wall");
    expect(html).toContain('data-testid="building-arrival"');
    expect(html).toContain(`src="${gravureUrl("wall")}"`);
    expect(html).toContain("Paroi");
    expect(html).toContain('aria-label="Niveau 3"');
    expect(html).toMatch(/<button[^>]*data-testid="sheet-action"/);
    expect(html).toContain('data-testid="sheet-cost-bricks"');
    expect(html).toContain('data-testid="sheet-cost-time"');
    expect(html.match(/data-testid="legend-open"/g)).toHaveLength(1);
  });

  it("n'existe pas avant les organites", () => {
    const tier = elementTier("buildSlots");
    expect(head(player({ tier: tier - 1 }), "symbiosome")).toBe("");
    expect(head(player({ tier }), "symbiosome")).toContain("Symbiosome");
  });

  it("garde le titre d'une page pour la voix : le nom du bâtiment n'est pas un second titre", () => {
    expect(head(player(), "wall")).not.toMatch(/<h\d/);
  });

  it("pendant le chantier : la jauge à la place du bouton, puis « Annuler » et l'accélérateur", () => {
    const state = player({
      construction: {
        organelle: "wall",
        toLevel: 4,
        endsAt: player().now + 3 * BOOST_MS,
        durationMs: 3 * BOOST_MS,
        helped: false,
      },
      boostMs: 2 * BOOST_MS,
      lastPaid: null,
    } as Partial<PlayerState>);
    const html = head(state, "wall");
    const [gauge, boost, next] = ["sheet-building", "boost-construction", "sheet-action"].map(
      (id) => html.indexOf(`data-testid="${id}"`),
    );
    expect(gauge).toBeGreaterThan(-1);
    expect(boost).toBeGreaterThan(gauge ?? NaN);
    expect(next).toBeGreaterThan(boost ?? NaN);
  });
});

describe("un toucher suffit", () => {
  const body = { matches: () => false };
  const boost = { matches: () => false };
  const working = player({
    construction: {
      organelle: "wall",
      toLevel: 4,
      endsAt: player().now + 3 * BOOST_MS,
      durationMs: 3 * BOOST_MS,
      helped: false,
    },
    boostMs: 2 * BOOST_MS,
  });

  function page(state: PlayerState, accepted: boolean) {
    const items = new Map<string, string>();
    const shelf = {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
    };
    countGesturesOn(shelf);
    const screen = { active: body as object };
    vi.stubGlobal("document", {
      body,
      get activeElement() {
        return screen.active;
      },
    });
    const focus = vi.fn(() => {
      screen.active = root;
    });
    const root = { focus, contains: () => true };
    const onOrder = vi.fn((order: Order) => order.type.length > 0 && accepted);
    const props = { state, id: "wall" as const, lang: "fr" as const, onOrder };
    const view = mountLive(BuildingHead, props, (tree) => {
      for (const { props: given } of walk(tree) as ReactElement<{
        readonly ref?: { current: unknown };
        readonly "data-testid"?: string;
      }>[])
        if (given["data-testid"] === "building-arrival" && given.ref !== undefined)
          given.ref.current = root;
    });
    const works = (order: Order, then: object, next: PlayerState = player()): void => {
      propsOf(view.tree(), SheetWorks)?.onOrder(order);
      screen.active = then;
      view.set({ ...props, state: next });
    };
    return { view, focus, screen, root, works, onOrder, gestures: () => pendingGestures(shelf) };
  }

  const touch = (accepted: boolean) => {
    const shown = page(player(), accepted);
    propsOf(shown.view.tree(), LevelHead)?.onAct({ type: "upgrade", organelle: "wall" });
    return shown;
  };

  it("donne l'ordre, compte le geste et garde le focus sur la page", () => {
    const { onOrder, gestures, focus } = touch(true);
    expect(onOrder).toHaveBeenCalledWith({ type: "upgrade", organelle: "wall" });
    expect(gestures()).toEqual({ levelFromPage: 1 });
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("refusé par le jeu : ni geste compté, ni focus déplacé", () => {
    const { gestures, focus } = touch(false);
    expect(gestures()).toEqual({});
    expect(focus).not.toHaveBeenCalled();
  });

  it("« Annuler » rend le focus à la tête, sans compter un niveau lancé", () => {
    const done = page(working, true);
    done.works({ type: "undoStart", target: "construction" }, body);
    expect(done.screen.active).toBe(done.root);
    expect(done.gestures()).toEqual({});
    const refused = page(working, false);
    refused.works({ type: "undoStart", target: "construction" }, body, working);
    expect(refused.focus).not.toHaveBeenCalled();
  });

  it("« Accélérer » garde le focus tant qu'il reste à l'écran, et le rend à la tête ensuite", () => {
    const order: Order = { type: "useBoost", target: "construction" };
    const shown = page(working, true);
    shown.works(order, boost, { ...working, boostMs: BOOST_MS });
    expect(shown.screen.active).toBe(boost);
    shown.works(order, body, { ...working, boostMs: 0 });
    expect(shown.screen.active).toBe(shown.root);
  });
});

const count = (html: string, part: string): number => html.split(part).length - 1;
const HEAD = 'data-testid="building-arrival"';

describe("la tête se pose en haut de la page où le bâtiment a mené (ADR 0125)", () => {
  it("la Paroi : une fois, avant le titre lu à voix haute", () => {
    const html = tabPage({ tab: "cell", rubric: "defense" }, "wall");
    expect(count(html, HEAD)).toBe(1);
    const title = html.search(/<h2[^>]*data-testid="page-title"[^>]*>Défense<\/h2>/);
    expect(title).toBeGreaterThan(html.indexOf(HEAD));
  });

  it("le Symbiosome : au-dessus des héros, pas une seconde fois autour de la page", () => {
    const chests = tabPage({ tab: "cell", rubric: "chests" }, "symbiosome", housed);
    expect(count(chests, HEAD)).toBe(1);
    expect(chests.indexOf('data-testid="hero-team"')).toBeGreaterThan(chests.indexOf(HEAD));
  });

  it("la défense ouverte par un lien garde la tête de la Paroi (ADR 0287)", () => {
    const linked = tabPage({ tab: "cell", rubric: "defense" }, null);
    expect(count(linked, HEAD)).toBe(1);
    const wall = { ...player().organelles, wall: 0 };
    const unbuilt = tabPage({ tab: "cell", rubric: "defense" }, null, player({ organelles: wall }));
    expect(unbuilt).toContain("Construire");
    expect(unbuilt).toContain('data-testid="night-set"');
  });

  it("sans bâtiment touché, la page garde son seul titre lu", () => {
    const plain = tabPage({ tab: "cell", rubric: "chests" }, null, housed);
    expect(plain).not.toContain(HEAD);
    expect(count(plain, 'data-testid="page-title"')).toBe(1);
  });

  it("un seul « ? » sur la page où mène chaque bâtiment (G-60)", () => {
    const pages = buildingPages();
    expect(new Set(pages.map(([id]) => id))).toEqual(
      new Set(["vacuole", "wall", "reticulum", "plasmid", "symbiosome"]),
    );
    for (const [id, place] of pages) {
      const html = tabPage(place, id, housed);
      const where = `${id} : ${String(place.rubric)}`;
      expect(count(html, 'data-testid="legend-open"'), where).toBe(1);
      const from = html.indexOf('data-testid="sheet-level"');
      const help = html.indexOf('data-testid="legend-open"');
      expect(from, where).toBeGreaterThan(html.indexOf(HEAD));
      expect(help, where).toBeGreaterThan(from);
      expect(help, where).toBeLessThan(html.indexOf('data-testid="sheet-action"'));
    }
  });

  it("sans bâtiment touché, le « ? » d'une page garde sa place", () => {
    const heroes = tabPage({ tab: "cell", rubric: "chests" }, null, housed);
    const troops = tabPage({ tab: "evolve", rubric: "troops" }, null, housed);
    for (const [html, before] of [
      [heroes, "hero-collection-door"],
      [troops, "drills-legend"],
    ] as const) {
      expect(count(html, 'data-testid="legend-open"'), before).toBe(1);
      const at = html.indexOf(`data-testid="${before}"`);
      expect(at, before).toBeGreaterThan(-1);
      expect(html.indexOf('data-testid="legend-open"'), before).toBeGreaterThan(at);
    }
  });
});

describe("la forme de la tête de page", () => {
  it("ne s'étire pas quand la page laisse de la hauteur : le bouton reste sous le nom", () => {
    const css = readSheet("../ui/BuildingHead.css");
    expect(ruleOf(css, ".building-head")).toContain("align-content: start");
    expect(ruleOf(css, ".building-head")).not.toContain("flex");
    expect(ruleOf(css, ".research-head > .building-head")).toContain("flex: 1 1 100%");
  });

  it("le « ? » ouvert ne remonte pas sous le bouton : seule une fiche resserre sa légende", () => {
    const css = readSheet("../ui/SheetLegend.css");
    const small = css.split("@media (max-width: 359px), (max-height: 719px) {")[1];
    expect(small).toMatch(/^\s*\.sheet > \.sheet-legend \{\s*margin-top: calc\(-1/);
    expect(css.match(/margin-top/g)).toHaveLength(2);
  });
});
