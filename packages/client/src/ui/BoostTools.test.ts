import { MICRO, applyOrder, boostChoices, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, chapterDay } from "@o27/data";
import type { BoostTarget, Order } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { sheetLegend } from "../game/sheetLegend";
import { readSheet, ruleOf } from "../game/tokenSheet.fixture";
import { BoostTools } from "./BoostTools";
import { walk } from "./heldHooks.fixture";
import { RankResearch } from "./RankResearch";
import { StockBoost } from "./StockBoost";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const NOW = 1_800_000_000_000;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
type Target = Exclude<BoostTarget, "training">;
const TARGETS: readonly Target[] = ["construction", "research", "rankResearch"];

const working = (leftMs: number, boostMs: number, more: Partial<PlayerState> = {}): PlayerState => {
  const base = createPlayer(7, NOW - 9 * 24 * HOUR, NOW, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    ...{ tier: 8, boostMs, startBoostMs: 0, nextRaidAt: null },
    construction: {
      organelle: "wall",
      toLevel: 4,
      endsAt: NOW + leftMs,
      durationMs: leftMs,
      helped: true,
    },
    research: { evolution: "venom", toLevel: 2, endsAt: NOW + leftMs },
    rankResearch: { rank: 3, endsAt: NOW + leftMs },
    ...more,
  };
};

const ENOUGH = working(3 * HOUR + 20 * MINUTE, 135 * HOUR);
const SHORT = working(30 * HOUR, 14 * HOUR + 5 * MINUTE);
const LAST = working(40 * MINUTE, 135 * HOUR);
const REST = working(5 * HOUR, 25 * MINUTE);
const IDLE = working(HOUR, HOUR, {
  ...{ construction: null, research: null, rankResearch: null },
});

type Tools = typeof BoostTools | typeof StockBoost;

function shown(tools: Tools, state: PlayerState, target: Target, lang: "fr" | "en" = "fr") {
  const html = renderToStaticMarkup(
    createElement(tools, { state, target, lang, onOrder: () => undefined }),
  );
  return [...html.matchAll(/<button([^>]*)>(.*?)<\/button>/g)].map(
    ([, , inside = ""]) =>
      inside
        .replace(/<[^>]*>/g, "|")
        .replace(/\|+/g, " » ")
        .split(" » ")[0],
  );
}

describe("accélérer et finir, sur le chantier, l'évolution et la recherche d'un niveau", () => {
  it("assez de réserve : une heure, ou finir", () => {
    for (const target of TARGETS) {
      expect(shown(BoostTools, ENOUGH, target)).toEqual(["Accélérer de 1 h", "Finir"]);
      expect(shown(BoostTools, ENOUGH, target, "en")).toEqual(["Speed up by 1 h", "Finish"]);
    }
  });

  it("pas assez : le second bouton dit le temps qu'il retire, à la minute du dessus", () => {
    for (const target of TARGETS)
      expect(shown(BoostTools, SHORT, target)).toEqual([
        "Accélérer de 1 h",
        "Accélérer de 14 h 05",
      ]);
  });

  it("un seul bouton quand un seul geste suffit, aucun sans rien en cours", () => {
    for (const target of TARGETS) {
      expect(shown(BoostTools, LAST, target)).toEqual(["Finir"]);
      expect(shown(BoostTools, REST, target)).toEqual(["Accélérer de 25 min"]);
      expect(shown(BoostTools, IDLE, target)).toEqual([]);
    }
  });

  it("la réserve se lit et se dit une fois, sur le premier bouton, arrondie à l'heure", () => {
    const html = (state: PlayerState): string =>
      renderToStaticMarkup(
        createElement(BoostTools, {
          ...{ state, target: "construction", lang: "fr" },
          onOrder: () => undefined,
        }),
      );
    expect(html(SHORT).match(/aria-label="[^"]*"/g)).toEqual([
      'aria-label="Accélérer de 1 h, 15 en réserve"',
    ]);
    expect(html(SHORT)).toContain("</svg>15<");
    expect(html(REST)).toContain('aria-label="Accélérer de 25 min, 1 en réserve"');
  });

  it("chaque bouton porte le signe de l'accélérateur", () => {
    for (const [state, signs] of [
      [ENOUGH, 2],
      [SHORT, 2],
      [LAST, 1],
      [REST, 1],
    ] as const) {
      const html = renderToStaticMarkup(
        createElement(BoostTools, {
          ...{ state, target: "research", lang: "fr" },
          onOrder: () => undefined,
        }),
      );
      const buttons = html.match(/<button.*?<\/button>/g) ?? [];
      expect(buttons).toHaveLength(signs);
      for (const button of buttons) expect(button).toContain('data-icon="boost"');
      expect(html.match(/<\/svg>\d+</g)).toHaveLength(1);
    }
  });

  it("aucun bouton ni légende avant le palier des accélérateurs", () => {
    const opens = BALANCE.boost.tier;
    const at = (tier: number): PlayerState => ({ ...ENOUGH, tier });
    const named = (state: PlayerState) => sheetLegend(state, "wall", "fr").map(({ id }) => id);
    expect(shown(BoostTools, at(opens - 1), "construction")).toEqual([]);
    expect(named(at(opens - 1))).not.toContain("boost");
    expect(named(at(opens - 1))).toContain("time");
    expect(shown(BoostTools, at(opens), "construction")).toEqual(["Accélérer de 1 h", "Finir"]);
    expect(named(at(opens))).toContain("boost");
  });

  it("l'heure offerte se sert avant ce palier, seule comptée, et le « ? » le dit (ADR 0236)", () => {
    const hour = { tier: 1, startBoostMs: HOUR };
    const state = working(5 * MINUTE, 10 * HOUR, hour);
    const long = working(3 * HOUR, 10 * HOUR, hour);
    for (const target of ["research", "rankResearch"] as const)
      expect(shown(BoostTools, { ...long, tier: BALANCE.boost.tier - 1 }, target)).toEqual([]);
    for (const target of TARGETS) {
      expect(shown(StockBoost, { ...long, tier: BALANCE.boost.tier - 1 }, target)).toEqual([]);
      expect(shown(StockBoost, { ...long, tier: BALANCE.boost.tier }, target)).toHaveLength(2);
    }
    for (const [lang, finish] of [
      ["fr", "Finir"],
      ["en", "Finish"],
    ] as const)
      expect(shown(BoostTools, state, "construction", lang)).toEqual([finish]);
    expect(shown(BoostTools, long, "construction")).toEqual(["Accélérer de 1 h"]);
    const html = renderToStaticMarkup(
      createElement(BoostTools, {
        ...{ state, target: "construction", lang: "fr" },
        onOrder: () => undefined,
      }),
    );
    expect(html).toContain('aria-label="Finir, 1 en réserve"');
    const told = (now: PlayerState) =>
      sheetLegend(now, "wall", "fr").find(({ id }) => id === "boost")?.text;
    expect(told(state)).toContain(
      `${String(BALANCE.boost.startMinutes)} minutes de votre premier coffre`,
    );
    expect(told(state)).toContain(`jour ${String(chapterDay(BALANCE.boost.tier))}`);
    expect(told(state)).not.toMatch(/[{}]/);
    expect(told({ ...state, tier: BALANCE.boost.tier })).not.toContain("premier coffre");
  });
});

describe("dans le stock", () => {
  it("chaque bouton dit ce qu'il finit et le temps qu'il retire", () => {
    expect(TARGETS.flatMap((target) => shown(StockBoost, ENOUGH, target))).toEqual([
      ...["Accélérer le chantier", "Finir · 3 h 20"],
      ...["Accélérer l’évolution", "Finir · 3 h 20"],
      ...["Accélérer la recherche", "Finir · 3 h 20"],
    ]);
    expect(shown(StockBoost, SHORT, "research")).toEqual([
      "Accélérer l’évolution",
      "Accélérer de 14 h 05",
    ]);
    expect(TARGETS.flatMap((target) => shown(StockBoost, LAST, target))).toEqual([
      "Finir le chantier",
      "Finir l’évolution",
      "Finir la recherche",
    ]);
    expect(TARGETS.flatMap((target) => shown(StockBoost, LAST, target, "en"))).toEqual([
      "Finish the worksite",
      "Finish the evolution",
      "Finish the research",
    ]);
    expect(shown(StockBoost, REST, "construction")).toEqual(["Accélérer le chantier · 25 min"]);
  });

  it("rien en cours : un seul bouton, éteint, qui dit pourquoi (F-03)", () => {
    const html = (state: PlayerState, target: Target): string =>
      renderToStaticMarkup(
        createElement(StockBoost, {
          ...{ state, target, lang: "fr" },
          onOrder: () => undefined,
        }),
      );
    for (const [target, label, why] of [
      ["construction", "Accélérer le chantier", "Aucun chantier en cours"],
      ["research", "Accélérer l’évolution", "Aucune évolution en cours"],
      ["rankResearch", "Accélérer la recherche", "Aucune recherche de niveau en cours"],
    ] as const) {
      expect(shown(StockBoost, IDLE, target)).toEqual([label]);
      expect(html(IDLE, target)).toMatch(/<button[^>]* disabled=""/);
      expect(html(IDLE, target)).toContain(why);
      expect(html(ENOUGH, target)).not.toContain(why);
    }
    expect(html(IDLE, "rankResearch")).toContain("Rechercher le niveau");
  });
});

describe("un second toucher (ADR 0219)", () => {
  type Pressed = ReactElement<{
    readonly "data-testid"?: string;
    readonly onClick: (event: { readonly timeStamp: number }) => void;
  }>;

  function player(tools: Tools, first: PlayerState, target: Target) {
    let state = first;
    const sent: Order[] = [];
    const onOrder = (order: Order): boolean => {
      sent.push(order);
      const step = applyOrder(state, order, state.now);
      if (step.ok) state = step.state;
      return step.ok;
    };
    const props = () => ({ ...{ state, target, onOrder }, lang: "fr" as const });
    const view = mountLive(tools, props());
    return {
      sent,
      state: () => state,
      touch: (id: string, timeStamp: number) => {
        const button = (walk(view.tree()) as Pressed[]).find(
          (one) => one.props["data-testid"] === id,
        );
        if (button === undefined) throw new Error(`pas de bouton ${id}`);
        button.props.onClick({ timeStamp });
        view.set(props());
      },
    };
  }

  const queued: PlayerState = {
    ...ENOUGH,
    organelles: { ...ENOUGH.organelles, wall: 14 },
    construction: {
      organelle: "wall",
      toLevel: 15,
      endsAt: NOW + 3 * HOUR,
      durationMs: 3 * HOUR,
      helped: true,
    },
    buildQueue: [{ organelle: "wall", toLevel: 16, paid: { sugar: 0, bricks: 0 } }],
  };

  it("après « Finir », les touchers pressés n'entament pas le chantier suivant", () => {
    for (const [tools, whole, hour] of [
      [BoostTools, "boost-whole-construction", "boost-construction"],
      [StockBoost, "stock-boost-whole-construction", "stock-boost-construction"],
    ] as const) {
      const { sent, state, touch } = player(tools, queued, "construction");
      touch(whole, 1000);
      const once = state();
      expect(once.construction?.toLevel).toBe(16);
      for (const at of [1150, 1400, 1700]) touch(whole, at);
      touch(hour, 2000);
      expect(sent).toHaveLength(1);
      expect(state()).toEqual(once);
      touch(hour, 2500);
      expect(state().boostMs).toBe(once.boostMs - HOUR);
    }
  });

  it("après « Finir », un toucher pressé ne lance pas la recherche du niveau suivant", () => {
    const rich = { sugar: 90_000 * MICRO, bricks: 90_000 * MICRO, proteins: 90_000 * MICRO };
    let state = working(3 * HOUR, 9 * HOUR, { troopRank: 2, resources: rich });
    const organelles = Object.fromEntries(Object.keys(state.organelles).map((id) => [id, 12]));
    state = { ...state, organelles: { ...state.organelles, ...organelles } };
    const sent: Order[] = [];
    const onOrder = (order: Order): boolean => {
      sent.push(order);
      const step = applyOrder(state, order, state.now);
      if (step.ok) state = step.state;
      return step.ok;
    };
    const props = () => ({ state, lang: "fr" as const, onOrder, onOpenStore: () => undefined });
    const view = mountLive(RankResearch, props());
    type Asked = ReactElement<{ onOrder: (order: Order, at: number) => void; step?: unknown }>;
    const parts = () => walk(view.tree()) as Asked[];
    const finish = boostChoices(state, "rankResearch").at(-1)?.order;
    if (finish === undefined) throw new Error("pas de « Finir »");
    parts()
      .find((one) => one.type === BoostTools)
      ?.props.onOrder(finish, 1000);
    view.set(props());
    expect(state).toMatchObject({ troopRank: 3, rankResearch: null });
    const next = parts().find((one) => one.props.step !== undefined);
    if (next === undefined) throw new Error("pas de niveau suivant");
    const offer = mountLive(next.type as (props: object) => unknown, next.props);
    const go = (walk(offer.tree()) as Pressed[]).find(
      (one) => one.props["data-testid"] === "rank-research-go",
    );
    expect(go?.props).toMatchObject({ disabled: false });
    go?.props.onClick({ timeStamp: 1200 });
    expect(sent).toEqual([finish]);
    go?.props.onClick({ timeStamp: 1700 });
    expect(sent).toEqual([finish, { type: "researchRank" }]);
    expect(state.rankResearch?.rank).toBe(4);
  });

  it("l'heure se touche aussi vite qu'avant", () => {
    const { sent, state, touch } = player(BoostTools, ENOUGH, "research");
    for (const at of [1000, 1100, 1200]) touch("boost-research", at);
    expect(sent).toHaveLength(3);
    expect(state().boostMs).toBe(132 * HOUR);
    expect(state().research?.endsAt).toBe(NOW + 20 * MINUTE);
  });
});

describe("la rangée tient sur un petit téléphone", () => {
  it("la réserve est en Plex Mono 500, G-41", () => {
    const rule = ruleOf(readSheet("../ui/SheetFacts.css"), ".sheet-boost-left");
    expect(rule).toContain("font-family: var(--font-number)");
    expect(rule).toContain("font-weight: 500");
  });

  it("les boutons prennent la largeur de leur mot, sans passer sous 44 px de haut", () => {
    for (const [file, rule] of [
      ["../ui/SheetFacts.css", ".sheet-tools > .button"],
      ["../ui/Stock.css", ".stock-boost > .button"],
    ] as const)
      expect(ruleOf(readSheet(file), rule)).toContain("min-width: 0");
  });
});
