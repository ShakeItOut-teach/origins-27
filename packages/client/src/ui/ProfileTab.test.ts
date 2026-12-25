import { createPlayer, serializeState } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import type * as React from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { mountLive } from "../game/liveHooks.fixture";
import { portraitChoices } from "../game/portraitChoice";
import { createStore } from "../game/store";
import type { Remote } from "../game/store";
import { walk } from "./heldHooks.fixture";
import { PortraitCase } from "./PortraitCase";
import { PortraitNote } from "./PortraitNote";
import { ProfileTab } from "./ProfileTab";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const BORN = createPlayer(1, 0, 0);
const OWNED = { "heros-ammonite": { level: 1, stars: 1, experience: 0 } } as const;

function play(tier: number, change: Partial<PlayerState> = {}) {
  let state: PlayerState = { ...BORN, tier, apexTitle: "none", ...change };
  const sent: Order[] = [];
  const went: unknown[] = [];
  const refusals = new Set<(order: Order) => void>();
  const props: ComponentProps<typeof ProfileTab> = {
    lang: "fr",
    store: {
      getState: () => state,
      subscribe: () => () => undefined,
      onRefused: (listener) => {
        refusals.add(listener);
        return () => {
          refusals.delete(listener);
        };
      },
      send: (order) => {
        sent.push(order);
        return { ok: true, state, events: [] };
      },
    },
    onGo: (...to) => {
      went.push(to);
    },
  };
  const live = mountLive(ProfileTab, props);
  const press = (testId: string): void => {
    const parts = walk(live.tree()).flatMap((node) =>
      typeof node.type === "function" && node.type.name === "Parts"
        ? walk((node.type as (props: unknown) => unknown)(node.props))
        : [node],
    );
    const found = (parts as ReactElement<{ "data-testid"?: string; onClick?: () => void }>[]).find(
      (node) => node.props["data-testid"] === testId,
    );
    if (found === undefined) throw new Error(`${testId} absent`);
    found.props.onClick?.();
  };
  const pick = (id: string): void => {
    const found = (walk(live.tree()) as ReactElement<ComponentProps<typeof PortraitCase>>[]).find(
      (node) => node.type === PortraitCase && node.props.choice.id === id,
    );
    if (found === undefined) throw new Error(`${id} absent`);
    found.props.onPick();
  };
  const note = (): string => {
    const found = walk(live.tree()).find((node) => node.type === PortraitNote);
    return renderToStaticMarkup(found as ReactNode);
  };
  return {
    live,
    sent,
    went,
    press,
    pick,
    note,
    html: () => renderToStaticMarkup(live.tree() as ReactNode),
    refuse: (order: Order, adopted: Partial<PlayerState> = {}) => {
      state = { ...state, ...adopted };
      for (const tell of refusals) tell(order);
    },
    state: () => state,
    listeners: () => refusals.size,
    noteView: () => {
      const found = walk(live.tree()).find((node) => node.type === PortraitNote);
      return PortraitNote((found as ReactElement<Parameters<typeof PortraitNote>[0]>).props);
    },
  };
}

const heroes = { ...BORN.heroes, owned: OWNED };

const kept = new Map<string, string>();
const shelf = {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => {
    kept.set(key, value);
  },
};

beforeEach(() => {
  kept.clear();
  countGesturesOn(shelf);
});

describe("le Profil : composer sa photo (ADR 0191)", () => {
  it("toucher une figure gagnée l'envoie avec l'eau et le contour déjà portés", () => {
    const portrait = { figure: "cell", water: "cobalt", outline: "cilia" } as const;
    const game = play(0, { heroes, portrait });
    game.pick("heros-ammonite");
    expect(game.sent).toEqual([
      { type: "choosePortrait", figure: "heros-ammonite", water: "cobalt", outline: "cilia" },
    ]);
  });

  it("toucher ce qu'on porte déjà n'envoie rien", () => {
    const game = play(0);
    game.pick("cell");
    expect(game.sent).toEqual([]);
    expect(game.note()).toContain("Votre cellule");
  });

  it("un cadenas n'envoie rien : il dit ce qui manque et où le gagner (G-38)", () => {
    const game = play(0);
    game.pick("heros-mosasaure");
    expect(game.sent).toEqual([]);
    expect(game.note()).toContain("Mosasaure");
    expect(game.note()).toContain("À trouver dans un coffre de héros.");
    expect(game.note()).toContain("Aller aux coffres");
    expect(game.html()).toMatch(/is-aimed"[^>]*data-testid="portrait-choice-heros-mosasaure"/);
  });

  it("la cuirasse dit où l'on en est", () => {
    const counters = { ...BORN.counters, attacksRepelled: 6 };
    const game = play(5, { counters });
    game.press("portrait-part-outline");
    game.pick("cuirass");
    expect(game.note()).toMatch(/6\s\/\s10/);
    expect(game.note()).toContain("Repoussez 10 attaques.");
  });

  it("refusé par le serveur, un choix montre sa phrase, sur la partie qui revient", () => {
    const game = play(0, { heroes });
    game.pick("heros-ammonite");
    expect(game.note()).not.toContain("coffre");
    const [order] = game.sent;
    if (order === undefined) throw new Error("rien d'envoyé");
    game.refuse(order, { heroes: BORN.heroes });
    expect(game.note()).toContain("À trouver dans un coffre de héros.");
    expect(game.note()).toContain("Aller aux coffres");
  });

  it("refusé sans que rien manque, il le dit et propose de recommencer", () => {
    const game = play(0, { heroes });
    game.pick("heros-ammonite");
    const [order] = game.sent;
    if (order === undefined) throw new Error("rien d'envoyé");
    game.refuse(order);
    expect(game.note()).toContain("Ce choix n’a pas été gardé. Touchez-le à nouveau.");
    game.pick("cell");
    expect(game.note()).not.toContain("pas été gardé");
  });

  it("fermée, la fiche n'écoute plus les refus (F-16)", () => {
    const game = play(0);
    expect(game.listeners()).toBe(1);
    game.live.unmount();
    expect(game.listeners()).toBe(0);
  });

  it("la case visée remonte au-dessus de la phrase qui l'explique", () => {
    const moved = vi.fn();
    const choice = portraitChoices(play(0).state(), "figure").at(-1);
    if (choice === undefined) throw new Error("aucune case");
    const props = { choice, lang: "fr", cell: { hue: 1, seed: 1 }, named: false } as const;
    const view = mountLive(
      PortraitCase,
      { ...props, aimed: false, onPick: () => undefined },
      (tree) => {
        const { ref } = (tree as ReactElement<{ ref: { current: unknown } }>).props;
        ref.current = { scrollIntoView: moved };
      },
    );
    expect(moved).not.toHaveBeenCalled();
    view.set({ ...props, aimed: true, onPick: () => undefined });
    expect(moved).toHaveBeenCalledWith({ block: "nearest" });
  });

  it("changer de partie efface la phrase d'avant", () => {
    const game = play(0);
    game.pick("heros-mosasaure");
    game.press("portrait-part-water");
    expect(game.note()).not.toContain("Mosasaure");
  });

  it("chaque case porte son nom et son état pour un lecteur d'écran (G-57)", () => {
    const html = play(12).html();
    expect(html).toContain('aria-label="Votre cellule" aria-pressed="true"');
    expect(html).toContain('aria-label="Mosasaure, pas encore à vous" aria-pressed="false"');
    expect(html).toContain('aria-label="Votre APEX, pas encore à vous"');
    expect(html).toContain('role="status"');
  });

  it("le chemin mène où cela se gagne, et se compte (C-17)", () => {
    const game = play(0);
    game.pick("heros-mosasaure");
    const missing = walk(game.noteView()).find((node) => typeof node.type === "function");
    if (missing === undefined) throw new Error("phrase absente");
    const link = walk((missing.type as (props: unknown) => unknown)(missing.props)).find(
      (node) => node.type === "button",
    ) as ReactElement<{ onClick: () => void }> | undefined;
    link?.props.onClick();
    expect(game.went).toEqual([["cell", "chests"]]);
    expect(pendingGestures(shelf)).toEqual({ portraitLocked: 1, portraitPath: 1 });
  });
});

describe("le magasin du jeu et un portrait refusé", () => {
  it("le refus du serveur est dit après que son état a été repris", async () => {
    const mine: PlayerState = { ...BORN, heroes, apexTitle: "none" };
    const remote: Remote = {
      fetchState: () => Promise.resolve({ state: mine, absence: null, sanction: null }) as never,
      sendOrder: () => Promise.resolve({ state: { ...BORN, apexTitle: "none" }, refused: true }),
    };
    const store = createStore({
      clock: () => 0,
      storage: { getItem: () => serializeState(mine), setItem: () => undefined },
      newSeed: () => 1,
      newId: () => "o-1",
      remote,
    });
    expect(Object.keys(store.getState().heroes.owned)).toHaveLength(1);
    const heard: [string, number][] = [];
    const stop = store.onRefused((order) => {
      heard.push([order.type, Object.keys(store.getState().heroes.owned).length]);
    });
    const order = { type: "choosePortrait", figure: "cell", water: "cobalt", outline: "cilia" };
    store.send(order as Order);
    await new Promise((done) => setTimeout(done, 0));
    expect(heard).toEqual([["choosePortrait", 0]]);
    expect(store.getState().portrait).toBeNull();
    stop();
    store.send(order as Order);
    await new Promise((done) => setTimeout(done, 0));
    expect(heard).toHaveLength(1);
  });
});
