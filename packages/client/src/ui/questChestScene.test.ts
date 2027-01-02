import { applyOrder, createPlayer, drawQuests } from "@o27/core";
import type { PlayerState, Quest } from "@o27/core";
import type { Order } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ChestLoot } from "../game/chestLoot";
import { mountLive } from "../game/liveHooks.fixture";
import type { HeroView } from "../game/heroView";
import { guideDesk } from "../game/guideDesk";
import { onLootHome } from "../game/lootFlight";
import { CapsuleOpening } from "./CapsuleOpening";
import { CapsuleSummary } from "./CapsuleSummary";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { HeroChests } from "./HeroChests";
import { HeroCollection } from "./HeroCollection";
import { HeroTasks } from "./HeroTasks";
import { HeroesView } from "./HeroesView";
import { StageHead } from "./StageHead";
import { TakenLoot } from "./TakenLoot";
import { propsOf, walk } from "./heldHooks.fixture";
import { revealFor } from "./reveals.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const drawn = (tree: unknown): unknown => {
  const content = propsOf(tree, Dialog)?.children as ((id: string) => unknown) | undefined;
  return walk(content?.("titre")).flatMap((one) =>
    one.type === StageHead ? walk(StageHead(one.props as Parameters<typeof StageHead>[0])) : [one],
  );
};

const born = createPlayer(7, 0, 1000);
const base = {
  ...born,
  tier: 8,
  organelles: { ...born.organelles, symbiosome: 1 },
  heroes: { ...born.heroes, chests: 0, arrival: 0 },
};
const daily = drawQuests(base, 0);
const last = Math.max(...daily.items.map((quest, index) => (quest.challenge ? -1 : index)));
const challenge = daily.items.findIndex((quest) => quest.challenge);
const ready: PlayerState = {
  ...base,
  quests: {
    ...daily,
    items: daily.items.map((quest, index) =>
      index === last || index === challenge ? { ...quest, progress: quest.target } : quest,
    ),
  },
};

function page(start: PlayerState, shown: boolean[] = [], root: unknown = null) {
  const box = { state: start };
  const props = {
    state: start,
    lang: "fr" as const,
    view: "chests" as HeroView,
    send: (order: Order) => {
      const result = applyOrder(box.state, order, box.state.now);
      if (result.ok) box.state = result.state;
      return result;
    },
    onView: () => undefined,
    onScene: (open: boolean) => shown.push(open),
    isHeld: false,
  };
  const view = mountLive(HeroesView, props, (tree) => {
    const [top] = walk(tree) as ReactElement<{ ref?: { current: unknown } }>[];
    if (top?.props.ref) top.props.ref.current = root;
  });
  const claim = (index: number): void => {
    const home = (
      walk(view.tree()) as ReactElement<{ onClaim?: (index: number) => ChestLoot | null }>[]
    ).find((one) => one.props.onClaim);
    home?.props.onClaim?.(index);
  };
  return { box, props, view, claim, scene: () => propsOf(view.tree(), CapsuleOpening) };
}

const tasks = (state: PlayerState): string =>
  renderToStaticMarkup(
    createElement(HeroTasks, { state, lang: "fr", onClaim: () => null, taken: null, takes: 0 }),
  );

describe("les coffres du guide s'ouvrent par lot (ADR 0289)", () => {
  const paceOf = (opened: number) => {
    const { view, scene } = page({ ...base, heroes: { ...base.heroes, chests: 10, opened } });
    const home = walk(view.tree()) as ReactElement<{ onOpen?: (count: number) => void }>[];
    home.find((one) => one.props.onOpen)?.props.onOpen?.(10);
    expect(scene()?.reveals).toHaveLength(10);
    return scene()?.pace;
  };
  afterEach(() => {
    guideDesk().stop();
  });

  it("le premier coffre en grand, le lot suivant d'un coup ; sans le guide, rien ne change", () => {
    expect([paceOf(0), paceOf(10)]).toEqual([undefined, undefined]);
    guideDesk().begin();
    expect([paceOf(0), paceOf(10)]).toEqual(["first", "all"]);
  });
});

describe("toucher le coffre d'une quête (ADR 0177)", () => {
  it("ouvre tout de suite la scène de son coffre de héros, avec ses ressources", () => {
    const { box, claim, scene } = page(ready);
    claim(last);
    expect(scene()?.reveals).toHaveLength(1);
    expect(scene()?.taken).not.toBeNull();
    expect(box.state.heroes.chests).toBe(0);
    scene()?.onClose();
    expect(scene()).toBeNull();
  });

  it("la scène d'une quête se signale dans le geste qui prend la quête, et se retire à la fermeture", () => {
    const shown: boolean[] = [];
    const { claim, scene } = page(ready, shown);
    claim(last);
    expect(shown).toEqual([true]);
    scene()?.onClose();
    expect(shown).toEqual([true, false]);
    const again: boolean[] = [];
    const other = page(ready, again);
    other.claim(last);
    other.view.unmount();
    expect(again).toEqual([true, false]);
  });

  it("la scène refermée, les ressources de la quête partent vers leurs compteurs", () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    vi.stubGlobal("Image", vi.fn());
    vi.useFakeTimers();
    vi.stubGlobal("window", { setTimeout, clearTimeout });
    vi.stubGlobal("document", { documentElement: null });
    vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => "1.1s" }));
    const written = { getBoundingClientRect: () => ({ x: 10, y: 20, width: 40, height: 20 }) };
    const asked: string[] = [];
    const top = {
      closest: () => null,
      querySelector: (selector: string) => {
        asked.push(selector);
        return written;
      },
    };
    const loot = { sugar: 80_000_000, bricks: 0, proteins: 0, energy: 2, boosts: 0 };
    const leaves = {
      cross: (tree: unknown) => propsOf(tree, GlyphClose)?.onClose(),
      dialog: (tree: unknown) => propsOf(tree, Dialog)?.close?.onClose(),
      summary: (tree: unknown) => propsOf(tree, CapsuleSummary)?.onContinue(),
    };
    for (const [path, leave] of Object.entries(leaves)) {
      const flown: string[][] = [];
      const stop = onLootHome((launches) => flown.push(launches.map(({ kind }) => kind)));
      const left = vi.fn();
      const scene = mountLive(
        CapsuleOpening,
        { reveals: [], taken: loot, lang: "fr", onClose: left },
        (tree) => {
          for (const one of drawn(tree) as ReactElement<{
            className?: string;
            ref?: { current: unknown };
          }>[])
            if (one.props.className === "stage-head" && one.props.ref) one.props.ref.current = top;
        },
      );
      expect(flown, path).toEqual([]);
      if (path === "summary") {
        leave([scene.tree(), drawn(scene.tree())]);
        expect(left).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1100);
      }
      leave([scene.tree(), drawn(scene.tree())]);
      expect(flown, path).toEqual([["sugar", "energy"]]);
      expect(left, path).toHaveBeenCalledTimes(1);
      stop();
      scene.unmount();
    }
    expect(asked).toContain('[data-flight="sugar"]');
    const html = renderToStaticMarkup(createElement(TakenLoot, { loot, lang: "fr" }));
    expect([...html.matchAll(/data-flight="(\w+)"/g)].map(([, kind]) => kind)).toEqual([
      "sugar",
      "energy",
    ]);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("le défi donne ses ressources sans ouvrir de scène", () => {
    const shown: boolean[] = [];
    const { box, claim, scene } = page(ready, shown);
    claim(challenge);
    expect(shown).toEqual([]);
    expect(scene()).toBeNull();
    expect(box.state.quests?.items[challenge]?.claimed).toBe(true);
  });

  it("la scène montre et nomme les ressources prises ; sans quête, aucune ligne", () => {
    const scene = (taken: ChestLoot | null): string =>
      renderToStaticMarkup(
        createElement(CapsuleOpening, {
          reveals: [revealFor("rare", "new")],
          taken,
          lang: "fr",
          onClose: () => undefined,
        }),
      );
    const loot = { sugar: 80_000_000, bricks: 0, proteins: 0, energy: 0, boosts: 0 };
    expect(scene(loot)).toMatch(/data-testid="capsule-taken".*icon.*\+80/);
    expect(scene(null)).not.toContain('data-testid="capsule-taken"');
  });
});

describe("ce qui attend, quand la page des coffres se retrouve (ADR 0177)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function staged() {
    vi.stubGlobal("window", { innerHeight: 700 });
    vi.stubGlobal("document", { querySelectorAll: () => [] });
    const waits = {
      getBoundingClientRect: () => ({ top: 900, bottom: 944, left: 0, right: 300 }),
      scrollIntoView: vi.fn(),
    };
    const root = { querySelectorAll: () => [waits], focus: vi.fn() };
    const made = page(ready, [], root);
    waits.scrollIntoView.mockClear();
    return { ...made, root, waits, lowered: waits.scrollIntoView };
  }

  it("la scène refermée y descend et lui rend le focus", () => {
    const closed = staged();
    closed.claim(last);
    expect(closed.scene()?.returnFocus?.()).toBe(closed.waits);
    closed.scene()?.onClose();
    closed.view.tree();
    expect(closed.lowered).toHaveBeenCalledTimes(1);
  });

  it("au retour de la collection, ce qui attend se voit", () => {
    const { claim, scene, view, props, lowered } = staged();
    claim(last);
    scene()?.onClose();
    view.set({ ...props, view: "collection" });
    lowered.mockClear();
    propsOf(view.tree(), HeroCollection)?.onBack();
    view.set({ ...props, view: "chests" });
    expect(lowered).toHaveBeenCalledTimes(1);
  });

  it("le défi pris rend le focus à la page", () => {
    const { claim, root } = staged();
    claim(last);
    expect(root.focus).not.toHaveBeenCalled();
    claim(challenge);
    expect(root.focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
    claim(challenge);
    expect(root.focus).toHaveBeenCalledTimes(1);
  });
});

describe("le point or se pose sur ce qu'il faut toucher (ADR 0177)", () => {
  it("sur « Prendre » de chaque quête finie, et la quête finie en tête", () => {
    const html = tasks(ready);
    expect(html.match(/data-testid="quest-dot-\d+"/g)).toHaveLength(2);
    expect(html.match(/data-waits/g)).toHaveLength(2);
    const text = html.indexOf(`data-testid="claim-${String(last)}"`);
    expect(text).toBeGreaterThan(-1);
    expect(html.slice(0, text)).not.toContain("</li>");
  });

  it("aucune quête finie : aucun point", () => {
    expect(tasks({ ...base, quests: daily })).not.toMatch(/quest-dot-|data-waits/);
  });

  it("une quête prise garde sa place : rien ne bouge sous le doigt", () => {
    const props = { lang: "fr" as const, onClaim: () => null, taken: null, takes: 0 };
    const list = (
      walk(HeroTasks({ ...props, state: ready })) as ReactElement<{ quests?: readonly Quest[] }>[]
    ).find((one) => one.props.quests !== undefined);
    if (list === undefined) throw new Error("liste des quêtes absente");
    const view = mountLive(list.type as (props: unknown) => unknown, list.props);
    const order = (): unknown[] =>
      (walk(view.tree()) as ReactElement<{ index?: number }>[])
        .map((one) => one.props.index)
        .filter((index) => index !== undefined);
    const before = order();
    expect(before[0]).toBe(last);
    const taken = applyOrder(ready, { type: "claimQuest", index: last }, ready.now);
    if (!taken.ok) throw new Error(taken.error);
    view.set({ ...list.props, quests: taken.state.quests?.items ?? [] });
    expect(order()).toEqual(before);
  });

  it("plusieurs coffres : le point est sur « Ouvrir les n », comme l'anneau du tuto ; un seul : sur « Ouvrir »", () => {
    const chests = (count: number): string =>
      renderToStaticMarkup(
        createElement(HeroChests, {
          state: { ...base, heroes: { ...base.heroes, chests: count } },
          lang: "fr",
          onOpen: () => undefined,
          onClaim: () => null,
          taken: null,
          takes: 0,
        }),
      );
    const holders = (count: number): (string | undefined)[] =>
      chests(count)
        .split("</button>")
        .filter((part) => part.includes('data-testid="hero-open-dot"'))
        .map((part) => /<button[^>]*data-testid="([\w-]+)" data-waits=""/.exec(part)?.[1]);
    expect(holders(2)).toEqual(["hero-open-many"]);
    expect(holders(1)).toEqual(["hero-open-one"]);
    expect(holders(0)).toEqual([]);
    for (const [count, waits] of [
      [12, 1],
      [2, 1],
      [1, 1],
      [0, 0],
    ] as const)
      expect(chests(count).split("data-waits").length - 1).toBe(waits);
  });
});
