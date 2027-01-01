import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import type * as React from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { mountLive } from "../game/liveHooks.fixture";
import type { Live } from "../game/liveHooks.fixture";
import { networkLine } from "../game/network.fixture";
import { portraitChoices } from "../game/portraitChoice";
import type * as choice from "../game/portraitChoice";
import { propsOf, walk } from "./heldHooks.fixture";
import { PlayerFace } from "./PlayerFace";
import { Portrait } from "./Portrait";
import { PortraitCase } from "./PortraitCase";
import { PortraitCompose } from "./PortraitCompose";
import { PortraitNote } from "./PortraitNote";
import { ProfileTab } from "./ProfileTab";
import { TrueCell } from "./TrueCell";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

vi.mock("../game/portraitChoice", async (original) => {
  const real = await original<typeof choice>();
  return { ...real, portraitChoices: vi.fn(real.portraitChoices) };
});

type Face = ComponentProps<typeof PlayerFace>;

const BORN = createPlayer(1, 0, 0);
const OWNED = { "heros-ammonite": { level: 1, stars: 1, experience: 0 } } as const;

function play(tier: number, change: Partial<PlayerState> = {}) {
  let state: PlayerState = { ...BORN, tier, apexTitle: "none", ...change };
  const sent: Order[] = [];
  const went: unknown[] = [];
  const refusals = new Map<(order: Order) => void, Order["type"]>();
  const props: ComponentProps<typeof ProfileTab> = {
    lang: "fr",
    hidden: false,
    store: {
      getState: () => state,
      subscribe: () => () => undefined,
      onRefused: (type, listener) => {
        const hears = listener as (order: Order) => void;
        refusals.set(hears, type);
        return () => {
          refusals.delete(hears);
        };
      },
      send: (order) => {
        sent.push(order);
        return { ok: true, state, events: [] };
      },
      renamed: () => undefined,
    },
    community: null,
    onGo: (...to) => {
      went.push(to);
    },
  };
  const tab = mountLive(ProfileTab, props);
  let shown: Live<ComponentProps<typeof PortraitCompose>> | null = null;
  const view = (): unknown => {
    const held = propsOf(tab.tree(), PortraitCompose);
    if (held === null) shown?.unmount();
    if (held === null) shown = null;
    else if (shown === null) shown = mountLive(PortraitCompose, held);
    else shown.set(held);
    return shown?.tree() ?? null;
  };
  const nodes = () =>
    walk(view()).flatMap((node) =>
      typeof node.type === "function" && node.type.name === "Parts"
        ? walk((node.type as (props: unknown) => unknown)(node.props))
        : [node],
    );
  const press = (testId: string): void => {
    const found = (
      nodes() as ReactElement<{ "data-testid"?: string; onClick?: () => void }>[]
    ).find((node) => node.props["data-testid"] === testId);
    if (found === undefined) throw new Error(`${testId} absent`);
    found.props.onClick?.();
  };
  const pick = (id: string): void => {
    const found = (walk(view()) as ReactElement<ComponentProps<typeof PortraitCase>>[]).find(
      (node) => node.type === PortraitCase && node.props.choice.id === id,
    );
    if (found === undefined) throw new Error(`${id} absent`);
    found.props.onPick();
  };
  const note = (): string => {
    const found = walk(view()).find((node) => node.type === PortraitNote);
    return renderToStaticMarkup(found as ReactNode);
  };
  return {
    tab,
    view,
    nodes,
    hide: (hidden: boolean) => {
      tab.set({ ...props, hidden });
    },
    sent,
    went,
    press,
    pick,
    note,
    html: () => renderToStaticMarkup(view() as ReactNode),
    refuse: (order: Order, adopted: Partial<PlayerState> = {}) => {
      state = { ...state, ...adopted };
      for (const [tell, type] of refusals) if (type === order.type) tell(order);
    },
    become: (next: Partial<PlayerState>, hidden = false) => {
      state = { ...state, ...next };
      tab.set({ ...props, hidden });
    },
    state: () => state,
    listeners: () => refusals.size,
    noteView: () => {
      const found = walk(view()).find((node) => node.type === PortraitNote);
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

  it("une tête qui ne vient pas laisse la cellule dans l'aperçu et dans le bouton de la figure", () => {
    networkLine();
    const portrait = { figure: "heros-ammonite", water: "cobalt", outline: "cilia" } as const;
    const faces = (play(0, { heroes, portrait }).nodes() as ReactElement<Face>[]).filter(
      ({ type, props }) => type === PlayerFace && props.look.figure !== null,
    );
    expect(faces.map(({ props }) => props.size)).toEqual(["big", "icon"]);
    for (const { props } of faces) {
      const face = mountLive(PlayerFace, props);
      const drawn = (): ComponentProps<typeof Portrait> | null => propsOf(face.tree(), Portrait);
      expect(drawn()?.figure).toBe("heros-ammonite");
      drawn()?.onMissing?.("heros-ammonite");
      expect(drawn()).toMatchObject({ figure: "cell", water: "cobalt" });
    }
    vi.unstubAllGlobals();
  });

  it("montre la vraie cellule dans sa case, et près de « Figure » sans photo choisie (ADR 0281)", () => {
    const sizes = (change: Partial<PlayerState>, part = "figure"): string[] => {
      const game = play(0, { heroes, ...change });
      game.press(`portrait-part-${part}`);
      const nodes = game.nodes() as ReactElement<ComponentProps<typeof TrueCell>>[];
      const cases = (
        nodes as unknown as ReactElement<ComponentProps<typeof PortraitCase>>[]
      ).filter(({ type, props }) => type === PortraitCase && props.own !== undefined);
      return [
        ...nodes.filter(({ type }) => type === TrueCell).map(({ props }) => props.size),
        ...cases.map(({ props }) => `case ${props.choice.id}`),
      ];
    };
    const hero = { figure: "heros-ammonite", water: "night", outline: "membrane" } as const;
    expect(sizes({})).toEqual(["big", "icon", "case cell"]);
    expect(sizes({ portrait: { ...hero, figure: "cell", water: "cobalt" } })).toEqual([
      "icon",
      "case cell",
    ]);
    expect(sizes({ portrait: hero })).toEqual(["case cell"]);
    expect(sizes({}, "outline")).toEqual(["big", "icon"]);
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
    const aimed = (walk(game.view()) as ReactElement<ComponentProps<typeof PortraitCase>>[])
      .filter((node) => node.type === PortraitCase && node.props.aimed)
      .map((node) => node.props.choice.id);
    expect(aimed).toEqual(["heros-mosasaure"]);
  });

  it("la cuirasse dit où l'on en est", () => {
    const counters = { ...BORN.counters, attacksRepelled: 6 };
    const game = play(5, { counters });
    game.press("portrait-part-outline");
    game.pick("cuirass");
    expect(game.note()).toMatch(/6\s\/\s10/);
    expect(game.note()).toContain("Repoussez 10 attaques.");
  });

  it("gagné pendant que sa phrase est là, un choix dit son nom, sans parler de refus", () => {
    const counters = { ...BORN.counters, attacksRepelled: 9 };
    const game = play(5, { counters });
    game.press("portrait-part-outline");
    game.pick("cuirass");
    expect(game.note()).toMatch(/9\s\/\s10/);
    game.become({ counters: { ...counters, attacksRepelled: 10 } });
    expect(game.note()).toContain("<strong>Cuirasse</strong>");
    expect(game.note()).not.toContain("pas été gardé");
    expect(game.sent).toEqual([]);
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

  it("refusé, un choix qui n'est plus dans la liste le dit quand même (G-38)", () => {
    const counters = { ...BORN.counters, attacksRepelled: 10 };
    const game = play(5, { counters });
    game.press("portrait-part-outline");
    game.pick("cuirass");
    const [order] = game.sent;
    if (order === undefined) throw new Error("rien d'envoyé");
    game.refuse(order, { tier: 0, counters: BORN.counters });
    expect(game.html()).not.toContain('data-testid="portrait-choice-cuirass"');
    expect(game.note()).toContain("pas été gardé");
  });

  it("fermée, la fiche n'écoute plus les refus (F-16)", () => {
    const game = play(0);
    expect(game.listeners()).toBe(1);
    game.tab.unmount();
    expect(game.listeners()).toBe(0);
  });

  it("caché derrière Réglages, le Profil ne calcule rien (F-16)", () => {
    const game = play(0);
    game.view();
    game.hide(true);
    vi.mocked(portraitChoices).mockClear();
    game.become({ now: 5 }, true);
    expect(game.view()).toBeNull();
    expect(portraitChoices).not.toHaveBeenCalled();
  });

  it("caché, il garde la partie choisie et le refus reçu entre-temps", () => {
    const game = play(5, { heroes });
    game.press("portrait-part-outline");
    game.hide(true);
    game.refuse({ type: "choosePortrait", figure: "cell", water: "night", outline: "cuirass" });
    game.hide(false);
    expect(game.html()).toContain('data-testid="portrait-choice-cuirass"');
    expect(game.note()).toContain("Repoussez 10 attaques.");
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

  it("chaque bouton du Profil répond à l'appui comme les autres (G-12)", () => {
    const buttons =
      play(12)
        .html()
        .match(/<button[^>]*>/g) ?? [];
    expect(buttons.length).toBeGreaterThan(3);
    for (const button of buttons) expect(button).toContain('class="glyph-button ');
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
