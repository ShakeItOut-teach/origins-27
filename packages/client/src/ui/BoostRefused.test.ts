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
import { BoostTools } from "./BoostTools";
import { EvolutionPanel } from "./EvolutionPanel";
import { walk } from "./heldHooks.fixture";
import { SheetWorks } from "./SheetWorks";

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

function tools(target: BoostTarget, onOrder: (order: Order) => boolean | undefined) {
  const view = mountLive(BoostTools, { state: working, lang: "fr" as const, target, onOrder });
  const nodes = () => walk(view.tree()) as Node[];
  return {
    become: (state: PlayerState) => {
      view.set({ state, lang: "fr" as const, target, onOrder });
    },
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
    const heard: ((order: Order, code: string | null) => void)[] = [];
    held._currentValue = ((type: string, listener: (order: Order, code: string | null) => void) => {
      expect(type).toBe("useBoost");
      heard.push(listener);
      return () => undefined;
    }) as ListenRefusals;
    const sheet = tools("construction", () => true);
    const evolution = tools("research", () => true);
    sheet.touch("boost-whole-construction", 1000);
    for (const listener of heard) listener({ type: "useBoost", target: "construction" }, "noBoost");
    expect(sheet.told()).toBe(
      "Rien n’a été accéléré\u00A0: vos accélérateurs ne suffisent plus. Les coffres en donnent.",
    );
    expect(evolution.told()).toBeNull();
  });

  it("« Accélérer de 1 h » refusé parce que son chantier a fini : la fiche dit que rien n'a été dépensé", () => {
    const heard: ((order: Order, code: string | null) => void)[] = [];
    held._currentValue = ((_: string, listener: (order: Order, code: string | null) => void) => {
      heard.push(listener);
      return () => undefined;
    }) as ListenRefusals;
    const named = (target: BoostTarget, what: "wall" | "venom", level: number): Order => ({
      type: "useBoost",
      target,
      through: { goal: "hour", what, level },
    });
    const sheet = tools("construction", () => true);
    const evolution = tools("research", () => true);
    for (const listener of heard) listener(named("construction", "wall", 3), "nothingToBoost");
    expect(sheet.told()).toBe("Rien n’a été dépensé\u00A0: ce chantier n’était plus en cours.");
    expect(evolution.told()).toBeNull();
    sheet.touch("boost-construction", 1000);
    expect(sheet.told()).toBeNull();
    for (const listener of heard) listener(named("construction", "wall", 4), "nothingToBoost");
    expect(sheet.told()).toBe("Rien n’a été accéléré\u00A0: ce travail a déjà avancé ou changé.");
    for (const listener of heard) listener(named("research", "venom", 1), "nothingToBoost");
    expect(evolution.told()).toBe(
      "Rien n’a été dépensé\u00A0: cette évolution n’était plus en cours.",
    );
  });

  it("refusé pendant que la fiche montre encore son chantier, qui a fini : la phrase suit le chantier suivant", () => {
    const heard: ((order: Order, code: string | null) => void)[] = [];
    held._currentValue = ((_: string, listener: (order: Order, code: string | null) => void) => {
      heard.push(listener);
      return () => undefined;
    }) as ListenRefusals;
    const sheet = tools("construction", () => true);
    const finish: Order = {
      type: "useBoost",
      target: "construction",
      through: { goal: "finish", what: "wall", level: 4 },
    };
    for (const listener of heard) listener(finish, "nothingToBoost");
    sheet.become({
      ...working,
      construction: { organelle: "wall", toLevel: 5, endsAt: NOW + 9 * HOUR, helped: true },
    });
    expect(sheet.told()).toBe("Rien n’a été dépensé\u00A0: ce chantier n’était plus en cours.");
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

  it("la fiche de l'organite et le panneau des évolutions rendent la réponse de l'ordre", () => {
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
  });
});
