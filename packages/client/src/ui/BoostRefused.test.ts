import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { BoostTarget, Order } from "@o27/data";
import type * as React from "react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { neverRefused } from "../game/orderQueue";
import type { ListenRefusals } from "../game/orderQueue";
import { OrderRefusals } from "../game/orderRefusals";
import { translate } from "../game/text";
import { BoostTools } from "./BoostTools";
import { EvolutionPanel } from "./EvolutionPanel";
import { walk } from "./heldHooks.fixture";
import { RankResearch } from "./RankResearch";
import { SheetWorks } from "./SheetWorks";
import { StockBoost } from "./StockBoost";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const NOW = 1_800_000_000_000;
const HOUR = 3_600_000;

const working: PlayerState = {
  ...createPlayer(7, NOW - 9 * 24 * HOUR, NOW, { worldSeed: 27, slot: 4 }),
  ...{ tier: 8, boostMs: 135 * HOUR, nextRaidAt: null },
  construction: { organelle: "wall", toLevel: 4, endsAt: NOW + 3 * HOUR, helped: true },
  research: { evolution: "venom", toLevel: 2, endsAt: NOW + 3 * HOUR },
  rankResearch: { rank: 3, endsAt: NOW + 3 * HOUR },
};

type Node = ReactElement<{
  readonly "data-testid"?: string;
  readonly role?: string;
  readonly children?: unknown;
  readonly onClick?: (event: { readonly timeStamp: number }) => void;
  readonly onOrder?: (order: Order) => boolean | undefined;
}>;

const held = OrderRefusals as unknown as { _currentValue: ListenRefusals };

afterEach(() => {
  held._currentValue = neverRefused;
});

type Heard = (order: Order, code: string | null) => void;

function hearing(): Heard[] {
  const heard: Heard[] = [];
  held._currentValue = ((type: string, listener: Heard) => {
    expect(type).toBe("useBoost");
    heard.push(listener);
    return () => undefined;
  }) as ListenRefusals;
  return heard;
}

function tools(target: BoostTarget, onOrder: (order: Order) => boolean | undefined) {
  const view = mountLive(BoostTools, { state: working, lang: "fr" as const, target, onOrder });
  const nodes = () => walk(view.tree()) as Node[];
  return {
    touch: (id: string, timeStamp: number) => {
      nodes()
        .find((one) => one.props["data-testid"] === id)
        ?.props.onClick?.({ timeStamp });
    },
    told: (): string | null => {
      const line = nodes().find((one) => one.props["data-testid"] === `boost-refused-${target}`);
      if (line === undefined) return null;
      expect(line.props.role).toBe("status");
      return String(line.props.children);
    },
  };
}

describe("un « Finir » refusé dit pourquoi (F-05, G-38)", () => {
  it("refusé sur l'appareil : la fiche dit que rien n'a été accéléré", () => {
    const sheet = tools("construction", () => false);
    expect(sheet.told()).toBeNull();
    sheet.touch("boost-whole-construction", 1000);
    expect(sheet.told()).toBe("Rien n’a été accéléré\u00A0: ce travail a déjà avancé ou changé.");
  });

  it("refusé par le serveur faute de réserve : elle le dit, et où en trouver", () => {
    const heard = hearing();
    const sheet = tools("construction", () => true);
    const evolution = tools("research", () => true);
    const levels = tools("rankResearch", () => true);
    sheet.touch("boost-whole-construction", 1000);
    for (const listener of heard) listener({ type: "useBoost", target: "construction" }, "noBoost");
    expect(sheet.told()).toBe(
      "Rien n’a été accéléré\u00A0: vos accélérateurs ne suffisent plus. Les coffres en donnent.",
    );
    expect(evolution.told()).toBeNull();
    expect(levels.told()).toBeNull();
    const finish: Order = {
      ...{ type: "useBoost", target: "rankResearch" },
      through: { goal: "finish", what: "troopRank", level: 3 },
    };
    for (const listener of heard) listener(finish, "nothingToBoost");
    expect(levels.told()).toBe("Rien n’a été accéléré : ce travail a déjà avancé ou changé.");
    expect(evolution.told()).toBeNull();
  });

  it("refusé depuis le stock : la rangée dit pourquoi, même sans réserve", () => {
    const targets = ["construction", "research", "rankResearch"] as const;
    for (const target of targets)
      for (const boostMs of [135 * HOUR, 0]) {
        const heard = hearing();
        const rows = targets.map((one) => {
          const props = { lang: "fr" as const, target: one, onOrder: () => true };
          const view = mountLive(StockBoost, { ...props, state: working });
          return {
            one,
            show: (change: Partial<PlayerState>) => {
              view.set({ ...props, state: { ...working, ...change } });
            },
            nodes: () => walk(view.tree()) as Node[],
          };
        });
        const told = () =>
          rows.flatMap(({ one, nodes }) =>
            nodes()
              .filter(({ props }) => props["data-testid"] === `stock-refused-${one}`)
              .map(({ props }) => [one, props.role, props.children]),
          );
        expect(told()).toEqual([]);
        for (const { show } of rows) show({ boostMs });
        for (const listener of heard) listener({ type: "useBoost", target }, "noBoost");
        expect(told()).toEqual([[target, "status", translate("fr", "boost.refusedShort")]]);
        const buttons = () =>
          rows.flatMap(({ nodes }) => nodes().filter(({ type }) => type === "button"));
        expect(buttons().length > 0).toBe(boostMs > 0);
        for (const { show } of rows) show({ boostMs, tier: 6 });
        expect(buttons()).toEqual([]);
      }
  });

  it("refusé depuis le stock, sur l'appareil : la rangée le dit aussi", () => {
    const view = mountLive(StockBoost, {
      ...{ state: working, lang: "fr" as const, target: "rankResearch" as const },
      onOrder: () => false,
    });
    const find = (id: string) =>
      (walk(view.tree()) as Node[]).find(({ props }) => props["data-testid"] === id);
    find("stock-boost-whole-rankResearch")?.props.onClick?.({ timeStamp: 1000 });
    expect(find("stock-refused-rankResearch")?.props.children).toBe(
      translate("fr", "boost.refused"),
    );
  });

  it("un toucher accepté efface la raison", () => {
    let answer = false;
    const sheet = tools("construction", () => answer);
    sheet.touch("boost-construction", 1000);
    expect(sheet.told()).not.toBeNull();
    answer = true;
    sheet.touch("boost-construction", 2000);
    expect(sheet.told()).toBeNull();
  });

  it("la fiche de l'organite, les évolutions et les niveaux rendent la réponse de l'ordre", () => {
    const refuse = (): boolean => false;
    const works = walk(SheetWorks({ state: working, id: "wall", lang: "fr", onOrder: refuse }));
    const sheetTools = (works as Node[]).find((one) => one.type === BoostTools);
    expect(sheetTools?.props.onOrder?.({ type: "useBoost", target: "construction" })).toBe(false);
    const panel = mountLive(EvolutionPanel, {
      ...{ state: working, lang: "fr" as const, onOrder: refuse, onOpenStore: () => undefined },
      ...{ title: "", help: null },
    });
    const panelTools = (walk(panel.tree()) as Node[]).find((one) => one.type === BoostTools);
    expect(panelTools?.props.onOrder?.({ type: "useBoost", target: "research" })).toBe(false);
    const levels = mountLive(RankResearch, {
      ...{ state: working, lang: "fr" as const, onOrder: refuse, onOpenStore: () => undefined },
    });
    const levelTools = (walk(levels.tree()) as Node[]).find((one) => one.type === BoostTools);
    expect(levelTools?.props.onOrder?.({ type: "useBoost", target: "rankResearch" })).toBe(false);
  });
});
