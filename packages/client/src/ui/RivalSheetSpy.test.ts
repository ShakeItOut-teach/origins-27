import { applyOrder, partyOf } from "@o27/core";
import type { HumanIntel, PlayerState, Rival } from "@o27/core";
import type { Order } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { mountLive } from "../game/liveHooks.fixture";
import { allied, neighbour, withHuman } from "../game/neighbours.fixture";
import { notEnoughText } from "../game/sendText";
import { PREYS, at, sent } from "../game/sorties.fixture";
import type { PartyPick } from "../game/useParty";
import { walk } from "./heldHooks.fixture";
import { RivalSheet } from "./RivalSheet";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  const { liveHooks } = await import("../game/liveHooks.fixture");
  return { ...real, ...liveHooks(real) };
});

type Any = ReactElement<Record<string, unknown>>;
const inside = (element: Any): unknown =>
  (element.type as (props: unknown) => unknown)(element.props);
const parts = (tree: unknown): Any[] => walk(tree) as Any[];

function pieces(tree: unknown): { readonly top: string; readonly spy: Any } {
  const [frame] = parts(tree);
  if (frame === undefined) throw new Error("fiche attendue");
  const dock = parts(inside(frame.props.dock as Any)).find((one) => "spy" in one.props);
  const spy = (dock?.props.spy as { readonly button: Any } | undefined)?.button;
  if (spy === undefined) throw new Error("bouton attendu");
  return {
    top: renderToStaticMarkup(createElement("div", {}, frame.props.children as ReactElement)),
    spy: inside(spy) as Any,
  };
}

const docked = (tree: unknown): string =>
  renderToStaticMarkup(createElement("div", {}, parts(tree)[0]?.props.dock as ReactElement));

function quick(tree: unknown): { readonly why: string; readonly pick: PartyPick } {
  const shown = parts(tree)[0]?.props.quick as Any | undefined;
  if (shown?.props === undefined) throw new Error("raccourcis attendus");
  return shown.props as never;
}

const FAILED = 'data-testid="rival-spy-failed"';

const kept = new Map<string, string>();
const store = {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => void kept.set(key, value),
};

describe("toucher « Espionner »", () => {
  beforeEach(() => {
    kept.clear();
    vi.stubGlobal("window", { localStorage: store });
    countGesturesOn(store);
  });
  afterEach(() => {
    countGesturesOn(null);
    vi.unstubAllGlobals();
  });

  const base = allied();
  const state: PlayerState = {
    ...base,
    energy: 100,
    organelles: { ...base.organelles, symbiosome: 1, receptor: 3 },
    spies: 2,
    spiesAt: base.now,
  };
  const simulated = neighbour(state);
  const rival = simulated;
  const report = (won: boolean): PlayerState => ({
    ...state,
    reports: [
      {
        at: state.now,
        kind: "spy",
        won,
        who: rival.id,
        troops: 0,
        sugar: 0,
        bricks: 0,
        proteins: 0,
        lost: 0,
      },
      ...state.reports,
    ],
  });

  function open(onOrder: (order: Order) => boolean, rival: Rival = simulated) {
    const props = { rival, lang: "fr" as const, onOrder, onClose: () => undefined };
    const live = mountLive(RivalSheet, { ...props, state });
    return {
      touch: () => {
        (pieces(live.tree()).spy.props.onClick as () => void)();
      },
      top: () => pieces(live.tree()).top,
      why: () => quick(live.tree()).why,
      best: () => quick(live.tree()).pick.best,
      dock: () => docked(live.tree()),
      above: () => parts(live.tree())[0]?.props.above,
      take: (hunter: number) => {
        quick(live.tree()).pick.set("hunter", hunter, "typed");
      },
      give: (next: PlayerState) => {
        live.set({ ...props, state: next });
      },
    };
  }

  it("toucher « Espionner » envoie l'ordre, le compte une fois, et dit l'échec", () => {
    const orders: Order[] = [];
    const page = open((order) => {
      orders.push(order);
      return true;
    });
    page.give(report(false));
    expect(page.top()).not.toContain(FAILED);
    page.touch();
    expect(orders).toEqual([{ type: "spyRival", rival: rival.id }]);
    expect(pendingGestures(store)).toEqual({ forecastSpy: 1 });
    expect(page.top()).toContain(FAILED);
    page.give(report(true));
    expect(page.top()).not.toContain(FAILED);
  });

  it("trois marches en cours et plus une cellule fille : l'ordre part, le moteur l'accepte", () => {
    const ready = { ...state, troops: partyOf({ hunter: 60 }) };
    const party = partyOf({ hunter: 20 });
    const full = [0, 1, 2].reduce(
      (one, index) => sent(one, { type: "sendHunt", prey: at(PREYS, index), party }),
      ready,
    );
    expect(full.troops).toEqual(partyOf());
    let spied: PlayerState | null = null;
    const page = open((order) => {
      const result = applyOrder(full, order, full.now);
      if (result.ok) spied = result.state;
      return result.ok;
    });
    page.give(full);
    expect(page.dock()).toMatch(/disabled=""[^>]*data-testid="rival-raid"/);
    page.touch();
    expect(spied).toMatchObject({ spies: 1, sorties: full.sorties });
  });

  it("contre un vrai joueur, un espionnage déjoué laisse « Juste assez » éteint et mène aux Récepteurs", () => {
    const organelles = { ...state.organelles, receptor: 5 };
    const troops = partyOf({ hunter: 20 });
    const human = withHuman({ ...state, organelles, troops }, rival);
    const page = open(() => true, human.rival);
    page.give({ ...human.state, reports: report(false).reports });
    expect(page.why()).toBe(notEnoughText({ known: "none" }, "fr", true));
    page.touch();
    expect(page.why()).toBe(notEnoughText({ known: "none" }, "fr"));
    expect(page.best()).toBeNull();
  });

  const spiedHuman = () => {
    const organelles = { ...state.organelles, receptor: 6 };
    const troops = partyOf({ hunter: 20 });
    const human = withHuman({ ...state, organelles, troops }, rival);
    const id = human.rival.id;
    const intel: HumanIntel = {
      ...{ at: state.now, level: 5, total: 0, sugar: 0, bricks: 0, proteins: 0, defense: 12 },
      ...{ troopsLow: 0, troopsHigh: 0, troops: null, shieldUntil: 0 },
    };
    const sent: PlayerState = {
      ...human.state,
      spiedUntil: { [id]: state.now + 3_600_000 },
      spyLevels: { [id]: 5 },
    };
    const told = (at: number): PlayerState => ({ ...sent, intel: { [id]: { ...intel, at } } });
    return { rival: human.rival, sent, told };
  };

  it("contre un vrai joueur, le rapport rendu par le serveur ramène le champ à la vue", () => {
    const human = spiedHuman();
    const page = open(() => true, human.rival);
    page.give(human.sent);
    const waiting = page.above();
    page.give(human.told(state.now));
    const first = page.above();
    expect(first).not.toBe(waiting);
    page.give(human.told(state.now));
    expect(page.above()).toBe(first);
    page.give(human.told(state.now + 1));
    expect(page.above()).not.toBe(first);
  });

  it("la dernière sonde déjouée à son tour, la ligne qui arrive en bas ramène aussi le champ", () => {
    const page = open(() => true);
    page.touch();
    page.give({ ...report(false), spies: 1 });
    const once = page.above();
    page.give({ ...report(false), spies: 0 });
    expect(page.above()).not.toBe(once);
  });

  it("contre un joueur espionné, l'ajout passe devant un espionnage plus haut", () => {
    const human = spiedHuman();
    const page = open(() => true, human.rival);
    page.give(human.told(state.now));
    const best = page.best()?.hunter ?? 0;
    expect(best).toBeGreaterThan(1);
    page.take(best - 1);
    expect(page.dock()).toContain('data-testid="forecast-add"');
    expect(page.dock()).not.toContain('data-testid="rival-spy"');
    page.take(best);
    expect(page.dock()).toContain('data-testid="rival-spy"');
    expect(page.dock()).not.toContain('data-testid="forecast-add"');
  });

  it("un ordre refusé sur l'appareil n'annonce pas de sonde perdue", () => {
    const page = open(() => false);
    page.give(report(false));
    page.touch();
    expect(page.top()).not.toContain(FAILED);
  });
});
