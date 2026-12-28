import { createPlayer, drawQuests } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type * as React from "react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { createQuestTrip } from "../game/questTrip";
import { propsOf } from "./heldHooks.fixture";
import { QuestTrip } from "./QuestTrip";
import { Voice } from "./Voice";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

type Props = ComponentProps<typeof QuestTrip>;

const REST = 1100;
const born = createPlayer(7, 0, 1000);
const base = { ...born, tier: 8, heroes: { ...born.heroes, chests: 0, arrival: 0 } };
const daily = drawQuests(base, 0);

function finished(...which: readonly number[]): PlayerState {
  const items = daily.items.map((quest, index) =>
    which.includes(index) ? { ...quest, progress: quest.target } : quest,
  );
  return { ...base, quests: { ...daily, items } };
}

const SLIDE = { tab: "cell", rubric: "slide" } as const;
const CHESTS = { tab: "cell", rubric: "chests" } as const;
const NOT_GUIDED = { session: { running: null, know: null } };

function play(change: Partial<Props> = {}) {
  const present = new Set<string>();
  const page = new EventTarget();
  vi.stubGlobal("window", page);
  vi.stubGlobal("document", {
    hidden: false,
    documentElement: null,
    activeElement: null,
    querySelector: (selector: string) =>
      selector.split(",").some((one) => present.has(one.trim())) ? {} : null,
  });
  const trip = createQuestTrip(null);
  const news = { asking: false, tell: (): void => undefined };
  const went: string[] = [];
  let props: Props = {
    store: {
      subscribe: (tell) => {
        news.tell = tell;
        return () => undefined;
      },
      awaitsNews: () => news.asking,
    },
    state: finished(1),
    lang: "fr",
    here: SLIDE,
    news: { pending: false, shown: false },
    arrival: { busy: false },
    tutorial: NOT_GUIDED,
    announcing: false,
    onGo: (tab, rubric) => {
      went.push(`${tab}/${rubric}`);
      queueMicrotask(() => {
        set({ here: CHESTS });
      });
    },
    trip,
    ...change,
  };
  const live = mountLive(QuestTrip, props);
  live.tree();
  function set(next: Partial<Props>): void {
    props = { ...props, ...next };
    live.set(props);
  }
  const rest = async (ms = REST): Promise<void> => {
    live.tree();
    await vi.advanceTimersByTimeAsync(ms);
    live.tree();
  };
  return { live, page, present, news, trip, went, set, rest };
}

describe("le voyage vers le coffre d'une quête finie (ADR 0239)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => "1.1s" }));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("mène à la page des coffres au moment calme, le dit au lecteur d'écran, et n'y ramène pas", async () => {
    const { live, trip, went, set, rest } = play();
    expect(went).toEqual([]);
    await rest();
    expect(went).toEqual(["cell/chests"]);
    expect(trip.arrived()).toBe(1);
    expect(propsOf(live.tree(), Voice)?.children).toBe(
      "Quête finie\u00A0: son coffre est à prendre.",
    );
    set({ here: SLIDE });
    expect(live.tree()).toBeNull();
    await rest(REST * 5);
    expect(went).toHaveLength(1);
  });

  it("revenu de lui-même sur la page, rien n'est redit ; un autre voyage, si", async () => {
    const { live, set, rest } = play();
    await rest();
    expect(propsOf(live.tree(), Voice)).not.toBeNull();
    set({ here: SLIDE });
    live.tree();
    set({ here: CHESTS });
    expect(live.tree()).toBeNull();
    set({ here: SLIDE, state: finished(1, 2) });
    await rest();
    expect(propsOf(live.tree(), Voice)).not.toBeNull();
  });

  it("la visite menée finit quand le joueur quitte la page, pas avant", async () => {
    const { trip, set, rest } = play();
    await rest();
    trip.took();
    expect(trip.get().opened).toBe(1);
    set({ here: SLIDE });
    trip.took();
    expect(trip.get().opened).toBe(1);
  });

  it("attend la fin d'un guide, de l'arrivée, d'une annonce et des nouvelles du retour", async () => {
    const running = { session: { running: { id: "Cell" }, know: null } } as unknown;
    const know = { session: { running: null, know: { id: "Cell" } } } as unknown;
    const waits: readonly Partial<Props>[] = [
      { tutorial: running as Props["tutorial"] },
      { tutorial: know as Props["tutorial"] },
      { arrival: { busy: true } },
      { announcing: true },
      { news: { pending: true, shown: false } },
      { news: { pending: false, shown: true } },
    ];
    for (const held of waits) {
      const { went, set, rest, live } = play(held);
      await rest(REST * 3);
      expect(went, JSON.stringify(held)).toEqual([]);
      set({
        tutorial: NOT_GUIDED,
        arrival: { busy: false },
        announcing: false,
        news: { pending: false, shown: false },
      });
      await rest();
      expect(went).toHaveLength(1);
      live.unmount();
    }
  });

  it("la cellule est née, mais la fenêtre d'accueil attend ou se montre : aucun voyage avant la réponse (ADR 0235)", async () => {
    const born = { covered: false, busy: true };
    const { went, set, rest } = play({ arrival: born });
    await rest(REST * 3);
    expect(went).toEqual([]);
    set({ arrival: { busy: false } });
    await rest();
    expect(went).toEqual(["cell/chests"]);
  });

  it("au retour, attend la réponse du serveur : le bilan passe avant le coffre", async () => {
    const { went, news, rest } = play();
    news.asking = true;
    news.tell();
    await rest(REST * 3);
    expect(went).toEqual([]);
    news.asking = false;
    news.tell();
    await rest(REST * 2);
    expect(went).toHaveLength(1);
  });

  it("attend qu'une fiche se ferme, et que le doigt se lève", async () => {
    const { went, page, present, rest } = play();
    present.add(".veil");
    await rest(REST * 3);
    expect(went).toEqual([]);
    present.clear();
    page.dispatchEvent(Object.assign(new Event("pointerdown"), { pointerId: 1, buttons: 1 }));
    await rest(REST * 3);
    expect(went).toEqual([]);
    page.dispatchEvent(Object.assign(new Event("pointerup"), { pointerId: 1, buttons: 0 }));
    await rest();
    expect(went).toHaveLength(1);
  });

  it("déjà sur la page des coffres, rien ne bouge et rien n'est compté", async () => {
    const { live, trip, went, set, rest } = play({ here: CHESTS });
    await rest(REST * 3);
    expect(live.tree()).toBeNull();
    trip.took();
    expect(trip.get().opened).toBe(0);
    set({ here: SLIDE });
    await rest(REST * 3);
    expect(went).toEqual([]);
  });

  it("réglage coupé, ou aucune quête finie : aucun voyage", async () => {
    const off = play();
    off.trip.turn(false);
    await off.rest(REST * 3);
    expect(off.went).toEqual([]);
    const idle = play({ state: finished() });
    await idle.rest(REST * 3);
    expect(idle.went).toEqual([]);
    idle.set({ state: finished(2) });
    await idle.rest();
    expect(idle.went).toHaveLength(1);
  });
});
