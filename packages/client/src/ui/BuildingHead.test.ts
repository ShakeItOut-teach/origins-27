import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ALLIANCE_TECH_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { createElement, isValidElement } from "react";
import type * as React from "react";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import type { LevelOrder } from "../game/levelButton";
import { PageArrival } from "../game/pageFrame";
import type { Place } from "../game/tabs";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";
import { elementTier } from "../game/unlock";
import { arrivalLegend } from "../game/sheetLegend";
import { ArrivalGains } from "./ArrivalGains";
import { BuildingHead } from "./BuildingHead";
import { HeroesView } from "./HeroesView";
import { LevelHead } from "./LevelHead";
import { ResearchView } from "./ResearchView";
import type * as SlideParts from "./SlideParts";
import { TabPages } from "./TabPages";

vi.mock("./SlideParts", async (original) => ({
  ...(await original<typeof SlideParts>()),
  ...(await import("./SheetLegend")),
  ...(await import("./SheetWorks")),
}));

const direct = vi.hoisted((): { on: boolean; focus: () => void } => ({
  on: false,
  focus: () => undefined,
}));
vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return {
    ...real,
    useRef: (first: unknown) =>
      direct.on ? { current: { focus: direct.focus } } : real.useRef(first),
  };
});
vi.mock("../game/useLegend", async (original) => {
  const real = await original<{ readonly useLegend: (...given: unknown[]) => unknown }>();
  const { heldLegend } = await import("./legend.fixture");
  return {
    ...real,
    useLegend: (...given: unknown[]) => (direct.on ? heldLegend(false) : real.useLegend(...given)),
  };
});

afterEach(() => {
  direct.on = false;
  countGesturesOn(null);
});

function player(more: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, 0, 1000, { worldSeed: 3, slot: 4 });
  const rich = 900_000 * MICRO;
  return {
    ...base,
    tier: 12,
    organelles: { ...base.organelles, nucleus: 9, wall: 3, plasmid: 1 },
    resources: { sugar: rich, bricks: rich, proteins: rich },
    ...more,
  };
}

const head = (state: PlayerState, id: OrganelleId): string =>
  renderToStaticMarkup(createElement(BuildingHead, { state, id, lang: "fr", onOrder: () => true }));

describe("la tête d'un bâtiment sur sa page", () => {
  it("dit son icône, son nom et son niveau, et porte le bouton de niveau lui-même", () => {
    const html = head(player(), "wall");
    expect(html).toContain('data-testid="building-arrival"');
    expect(html).toContain('data-glyph="organelle-wall"');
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
      construction: { organelle: "wall", toLevel: 4, endsAt: 90_000, helped: false },
      boosts: 2,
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
  function touch(accepted: boolean) {
    direct.on = true;
    const items = new Map<string, string>();
    const shelf = {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
    };
    countGesturesOn(shelf);
    direct.focus = vi.fn();
    const onOrder = vi.fn(() => accepted);
    const page = BuildingHead({
      ...{ state: player(), id: "wall" as const, lang: "fr" as const, onOrder },
    }) as ReactElement<{ readonly children: ReactNode[] }>;
    const part = page.props.children.find(
      (child): child is ReactElement<{ readonly onAct: (order: LevelOrder) => void }> =>
        isValidElement(child) && child.type === LevelHead,
    );
    part?.props.onAct({ type: "upgrade", organelle: "wall" });
    return { onOrder, gestures: pendingGestures(shelf) };
  }

  it("donne l'ordre, compte le geste et garde le focus sur la page", () => {
    const { onOrder, gestures } = touch(true);
    expect(onOrder).toHaveBeenCalledWith({ type: "upgrade", organelle: "wall" });
    expect(gestures).toEqual({ levelFromPage: 1 });
    expect(direct.focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("refusé par le jeu : ni geste compté, ni focus déplacé", () => {
    expect(touch(false).gestures).toEqual({});
    expect(direct.focus).not.toHaveBeenCalled();
  });
});

function tabPage(place: Place, arrival: OrganelleId | null, state = player()): string {
  const nothing: ReactNode = null;
  return renderToStaticMarkup(
    createElement(TabPages, {
      ...{ state, lang: "fr", place, arrival, community: null },
      isNew: () => true,
      waiting: {},
      onRubric: () => undefined,
      onScene: () => undefined,
      feeds: { news: nothing, chat: nothing },
      incoming: nothing,
      onOrder: () => true,
      send: () => ({ ok: false as const, error: "locked" as const }),
      onOpenStore: () => undefined,
      onOpenOrganelle: () => undefined,
      stock: nothing,
    }),
  );
}

const count = (html: string, part: string): number => html.split(part).length - 1;
const HEAD = 'data-testid="building-arrival"';

describe("la tête se pose en haut de la page où le bâtiment a mené (ADR 0125)", () => {
  it("la Paroi : une fois, avant le titre lu à voix haute", () => {
    const html = tabPage({ tab: "stories", rubric: "defense" }, "wall");
    expect(count(html, HEAD)).toBe(1);
    const title = html.search(/<h2[^>]*data-testid="page-title"[^>]*>Défense<\/h2>/);
    expect(title).toBeGreaterThan(html.indexOf(HEAD));
  });

  it("les Jonctions : une fois, avant le titre et les icônes", () => {
    const tech = Object.fromEntries(ALLIANCE_TECH_IDS.map((id) => [id, 0]));
    const base = player();
    const member = {
      ...base,
      organelles: { ...base.organelles, junctions: 2 },
      alliance: {
        ...{ banner: "aby", freeUntil: 0, points: 0, credits: 0, day: 0, donations: 0, helped: 0 },
        ...{ gift: false, tech, recommended: null, syncedAt: 0 },
      },
    } as PlayerState;
    const html = tabPage({ tab: "alliance", rubric: "news" }, "junctions", member);
    expect(count(html, HEAD)).toBe(1);
    expect(html.indexOf(HEAD)).toBeLessThan(html.indexOf('data-testid="edge-title"'));
    expect(html.indexOf(HEAD)).toBeLessThan(html.indexOf('role="tablist"'));
  });

  it("le Symbiosome : au-dessus des héros, pas une seconde fois autour de la page", () => {
    const state = player();
    const nope = (): void => undefined;
    const chests = renderToStaticMarkup(
      createElement(
        PageArrival.Provider,
        {
          value: () =>
            createElement(BuildingHead, {
              ...{ state, id: "symbiosome", lang: "fr", onOrder: () => true },
            }),
        },
        createElement(HeroesView, {
          ...{ state, lang: "fr", view: "chests", onView: nope, onScene: nope },
          send: () => ({ ok: false as const, error: "locked" as const }),
        }),
      ),
    );
    expect(count(chests, HEAD)).toBe(1);
    expect(chests.indexOf('data-testid="hero-team"')).toBeGreaterThan(chests.indexOf(HEAD));
    expect(tabPage({ tab: "cell", rubric: "chests" }, "symbiosome")).not.toContain(HEAD);
  });

  it("sans bâtiment touché, la page garde son seul titre lu", () => {
    const plain = tabPage({ tab: "stories", rubric: "defense" }, null);
    expect(plain).not.toContain(HEAD);
    expect(count(plain, 'data-testid="page-title"')).toBe(1);
  });

  it.each(["cell", "genes"] as const)(
    "le Plasmide (%s) : le « ? » de la page prend la place de celui du bâtiment, un seul (G-60)",
    (part) => {
      const state = player();
      const html = renderToStaticMarkup(
        createElement(
          PageArrival.Provider,
          {
            value: (help?: ReactNode) =>
              createElement(BuildingHead, {
                ...{ state, id: "plasmid", lang: "fr", help, onOrder: () => true },
              }),
          },
          createElement(ResearchView, {
            ...{ state, lang: "fr", part, families: false, community: null },
            onOrder: () => undefined,
            onOpenStore: () => undefined,
          }),
        ),
      );
      expect(count(html, 'data-testid="legend-open"')).toBe(1);
      expect(html).not.toContain("À propos de cet organite");
      const from = html.indexOf('data-testid="sheet-level"');
      const help = html.indexOf('data-testid="legend-open"');
      expect(from).toBeGreaterThan(-1);
      expect(help).toBeGreaterThan(from);
      expect(help).toBeLessThan(html.indexOf('data-testid="sheet-action"'));
    },
  );
});

describe("la forme de la tête de page", () => {
  it("ne s'étire pas quand la page laisse de la hauteur : le bouton reste sous le nom", () => {
    const css = readSheet("../ui/BuildingHead.css");
    expect(ruleOf(css, ".building-head")).toContain("align-content: start");
    expect(ruleOf(css, ".building-head")).not.toContain("flex");
    expect(ruleOf(css, ".research-head > .building-head")).toContain("flex: 1 1 100%");
  });
});

describe("le « ? » de la page du Plasmide (ADR 0188)", () => {
  const opened = (arrived: boolean): string => {
    const state = player();
    return renderToStaticMarkup(
      createElement(
        PageArrival.Provider,
        { value: arrived ? () => createElement("i") : null },
        createElement(ArrivalGains, { state, lang: "fr" }),
      ),
    );
  };

  it("commence par les gains du bâtiment quand il y a mené, sinon non", () => {
    expect(opened(true)).toContain('data-testid="gains"');
    expect(opened(false)).toBe("");
  });

  it("nomme chaque icône du bouton de niveau une seule fois", () => {
    const own = [{ id: "sugar", icon: { kind: "line", name: "time" }, text: "déjà" }] as never[];
    const named = arrivalLegend(player(), "fr", own).map((entry) => entry.id);
    expect(named).toContain("levelUp");
    expect(named.filter((id) => id === "sugar")).toHaveLength(1);
    expect(arrivalLegend(null, "fr", own)).toBe(own);
  });
});
