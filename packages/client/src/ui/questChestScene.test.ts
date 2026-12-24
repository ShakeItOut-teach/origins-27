import { applyOrder, createPlayer, drawQuests } from "@o27/core";
import type { PlayerState, Quest } from "@o27/core";
import type { Order } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ChestLoot } from "../game/chestLoot";
import { mountLive } from "../game/liveHooks.fixture";
import { CapsuleOpening } from "./CapsuleOpening";
import { HeroChests } from "./HeroChests";
import { HeroTasks } from "./HeroTasks";
import { HeroesView } from "./HeroesView";
import { propsOf, walk } from "./heldHooks.fixture";
import { revealFor } from "./reveals.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const born = createPlayer(7, 0, 1000);
const base = { ...born, tier: 8, heroes: { ...born.heroes, chests: 0, arrival: 0 } };
const drawn = drawQuests(base, 0);
const last = Math.max(...drawn.items.map((quest, index) => (quest.challenge ? -1 : index)));
const challenge = drawn.items.findIndex((quest) => quest.challenge);
const ready: PlayerState = {
  ...base,
  quests: {
    ...drawn,
    items: drawn.items.map((quest, index) =>
      index === last || index === challenge ? { ...quest, progress: quest.target } : quest,
    ),
  },
};

function page(start: PlayerState) {
  const box = { state: start };
  const view = mountLive(HeroesView, {
    state: start,
    lang: "fr",
    view: "chests",
    send: (order: Order) => {
      const result = applyOrder(box.state, order, box.state.now);
      if (result.ok) box.state = result.state;
      return result;
    },
    onView: () => undefined,
  });
  const claim = (index: number): void => {
    const home = (
      walk(view.tree()) as ReactElement<{ onClaim?: (index: number) => ChestLoot | null }>[]
    ).find((one) => one.props.onClaim);
    home?.props.onClaim?.(index);
  };
  return { box, claim, scene: () => propsOf(view.tree(), CapsuleOpening) };
}

const tasks = (state: PlayerState): string =>
  renderToStaticMarkup(
    createElement(HeroTasks, { state, lang: "fr", onClaim: () => null, taken: null, takes: 0 }),
  );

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

  it("le défi donne ses ressources sans ouvrir de scène", () => {
    const { box, claim, scene } = page(ready);
    claim(challenge);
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
          onSeeHeroes: () => undefined,
        }),
      );
    const loot = { sugar: 80_000_000, bricks: 0, proteins: 0, energy: 0, boosts: 0 };
    expect(scene(loot)).toMatch(/data-testid="capsule-taken".*icon.*\+80/);
    expect(scene(null)).not.toContain('data-testid="capsule-taken"');
  });
});

describe("le point or se pose sur ce qu'il faut toucher (ADR 0177)", () => {
  it("sur « Prendre » de chaque quête finie, et la quête finie en tête", () => {
    const html = tasks(ready);
    expect(html.match(/wait-dot on-button/g)).toHaveLength(2);
    expect(html.match(/data-waits/g)).toHaveLength(2);
    const text = html.indexOf(`data-testid="claim-${String(last)}"`);
    expect(text).toBeGreaterThan(-1);
    expect(html.slice(0, text)).not.toContain("</li>");
  });

  it("aucune quête finie : aucun point", () => {
    expect(tasks({ ...base, quests: drawn })).not.toContain("wait-dot");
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

  it("sur « Ouvrir » tant que des coffres attendent, plus rien ensuite", () => {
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
    expect(chests(2).match(/wait-dot on-button/g)).toHaveLength(1);
    expect(chests(0)).not.toContain("wait-dot");
  });
});
