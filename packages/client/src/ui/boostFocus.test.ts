import { applyOrder, boostChoices, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { BoostTarget, Order } from "@o27/data";
import type * as React from "react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { BoostTools } from "./BoostTools";
import { EvolutionPanel } from "./EvolutionPanel";
import { walk } from "./heldHooks.fixture";
import { RankResearch } from "./RankResearch";
import { Stock } from "./Stock";
import { StockBoost } from "./StockBoost";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const NOW = 1_800_000_000_000;
const HOUR = 3_600_000;

const alone = (target: BoostTarget, boostMs: number): PlayerState => ({
  ...createPlayer(7, NOW - 9 * 24 * HOUR, NOW, { worldSeed: 27, slot: 4 }),
  ...{ tier: 8, boostMs, nextRaidAt: null, chests: [] },
  construction:
    target === "construction"
      ? {
          organelle: "wall",
          toLevel: 4,
          endsAt: NOW + 3 * HOUR,
          durationMs: 3 * HOUR,
          helped: true,
        }
      : null,
  research:
    target === "research" ? { evolution: "venom", toLevel: 2, endsAt: NOW + 3 * HOUR } : null,
  rankResearch: target === "rankResearch" ? { rank: 2, endsAt: NOW + 3 * HOUR } : null,
});

type Given = ReactElement<{
  readonly ref?: { current: unknown };
  readonly tabIndex?: number;
  readonly "data-testid"?: string;
  readonly target?: BoostTarget;
  readonly onOrder: (order: Order) => boolean;
  readonly onStart?: (at: number) => void;
}>;
type Page = (props: never) => unknown;

function finished(
  opens: (state: PlayerState, onOrder: (order: Order) => boolean) => [Page, object],
  id: string,
  tools: unknown,
  target: BoostTarget,
  first: PlayerState,
) {
  let state = first;
  const onOrder = (order: Order): boolean => {
    const step = applyOrder(state, order, state.now);
    if (!step.ok) throw new Error(step.error);
    state = step.state;
    return true;
  };
  const body = { matches: () => false };
  const pressed = { off: false, matches: () => pressed.off };
  const screen = { body, activeElement: pressed as object };
  vi.stubGlobal("document", screen);
  const root = {
    contains: (one: object) => one === pressed,
    focus: () => {
      screen.activeElement = root;
    },
  };
  const [page, props] = opens(state, onOrder);
  const view = mountLive(page as (props: object) => unknown, props, (tree) => {
    const held = (walk(tree) as Given[]).find((one) => one.props["data-testid"] === id);
    if (held?.props.ref !== undefined && held.props.tabIndex === -1) held.props.ref.current = root;
  });
  const whole = boostChoices(state, target).at(-1)?.order;
  const button = (walk(view.tree()) as Given[]).find(
    (one) => one.type === tools && one.props.target === target,
  );
  if (whole === undefined || button === undefined) throw new Error("pas de bouton « Finir »");
  button.props.onOrder(whole);
  return {
    screen,
    root,
    body,
    pressed,
    state: () => state,
    parts: () => walk(view.tree()) as Given[],
    show: (active: object) => {
      screen.activeElement = active;
      view.set(opens(state, onOrder)[1]);
    },
  };
}

const evolutions = (state: PlayerState, onOrder: (order: Order) => boolean): [Page, object] => [
  EvolutionPanel,
  { state, lang: "fr", onOrder, onOpenStore: () => undefined, title: "", help: null },
];

const levels = (state: PlayerState, onOrder: (order: Order) => boolean): [Page, object] => [
  RankResearch,
  { state, lang: "fr", onOrder, onOpenStore: () => undefined },
];

const stock = (state: PlayerState, onOrder: (order: Order) => boolean): [Page, object] => {
  const props = {
    ...{ state, onOrder, open: true, anchor: { current: null } },
    lang: "fr" as const,
    store: { onEvents: () => () => undefined },
    onFresh: () => undefined,
    onOpenChest: () => undefined,
  };
  const sheet = (walk(mountLive(Stock, props).tree()) as Given[]).find(
    (one) => typeof one.type === "function" && "items" in one.props,
  );
  if (sheet === undefined) throw new Error("pas de fiche du stock");
  return [sheet.type as Page, sheet.props];
};

it("le stock ne propose plus d'accélérer une recherche quand tous les niveaux sont acquis", () => {
  const rows = (troopRank: number, more: Partial<PlayerState> = {}) => {
    const first = { ...alone("construction", HOUR), troopRank, ...more };
    const [page, props] = stock(first, () => true);
    const view = mountLive(page as (props: object) => unknown, props);
    return (walk(view.tree()) as Given[]).filter((one) => one.type === StockBoost);
  };
  const targets = (...given: Parameters<typeof rows>) =>
    rows(...given)
      .filter(
        (one) => mountLive(one.type as (props: object) => unknown, one.props).tree() !== false,
      )
      .map((one) => one.props.target);
  expect(targets(4)).toEqual(["construction", "research", "rankResearch"]);
  const last = { rank: 5, endsAt: NOW + HOUR };
  expect(targets(4, { rankResearch: last })).toContain("rankResearch");
  expect(targets(5)).toEqual(["construction", "research"]);
  expect(rows(5)).toHaveLength(3);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("« Finir » au clavier, sans travail suivant (F-11)", () => {
  it("« Finir » rend le focus à la page des évolutions", () => {
    const page = finished(
      evolutions,
      "evolutions",
      BoostTools,
      "research",
      alone("research", 9 * HOUR),
    );
    expect(page.state().research).toBeNull();
    page.show(page.body);
    expect(page.screen.activeElement).toBe(page.root);
  });

  it("« Finir » rend le focus aux niveaux des cellules filles", () => {
    const page = finished(
      levels,
      "rank-research",
      BoostTools,
      "rankResearch",
      alone("rankResearch", 9 * HOUR),
    );
    expect(page.state()).toMatchObject({ rankResearch: null, troopRank: 2, boostMs: 6 * HOUR });
    page.show(page.body);
    expect(page.screen.activeElement).toBe(page.root);
  });

  it("« Rechercher le niveau » s'en va une fois touché : le focus revient aux niveaux", () => {
    const first = alone("rankResearch", 9 * HOUR);
    const rich = 90_000_000_000;
    const page = finished(levels, "rank-research", BoostTools, "rankResearch", {
      ...first,
      resources: { sugar: rich, bricks: rich, proteins: rich },
      organelles: { ...first.organelles, nursery: 12, reticulum: 12, wall: 12, vacuole: 12 },
    });
    page.show(page.pressed);
    expect(page.screen.activeElement).toBe(page.pressed);
    page
      .parts()
      .find((one) => one.props.onStart !== undefined)
      ?.props.onStart?.(9000);
    expect(page.state().rankResearch?.rank).toBe(3);
    page.show(page.body);
    expect(page.screen.activeElement).toBe(page.root);
  });

  it("« Finir » rend le focus à la page du stock, qu'il reste des accélérateurs ou non", () => {
    for (const target of ["construction", "research", "rankResearch"] as const) {
      const left = finished(stock, "stock-body", StockBoost, target, alone(target, 9 * HOUR));
      expect(left.state().boostMs).toBe(6 * HOUR);
      left.pressed.off = true;
      left.show(left.pressed);
      expect(left.screen.activeElement).toBe(left.root);
      const none = finished(stock, "stock-body", StockBoost, target, alone(target, 3 * HOUR));
      expect(none.state().boostMs).toBe(0);
      none.show(none.body);
      expect(none.screen.activeElement).toBe(none.root);
    }
  });
});
