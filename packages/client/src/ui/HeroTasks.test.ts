import { createPlayer, drawQuests } from "@o27/core";
import type { OrderResult } from "@o27/core";
import type * as React from "react";
import { createElement } from "react";
import type { Key, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ChestLoot } from "../game/chestLoot";
import { mountLive } from "../game/liveHooks.fixture";
import { HeroTasks } from "./HeroTasks";
import { HeroesView } from "./HeroesView";
import { walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const fresh = createPlayer(7, 0, 1000);
const state = { ...fresh, tier: 8, quests: drawQuests(fresh, 0) };

interface Home {
  readonly onClaim?: (index: number) => ChestLoot | null;
  readonly taken: ChestLoot | null;
  readonly takes: number;
}

function voice(home: Home): { readonly zone: Key | null; readonly said: Key | null } {
  const tasks = HeroTasks({
    state,
    lang: "fr",
    onClaim: () => null,
    taken: home.taken,
    takes: home.takes,
  });
  const zone = walk(tasks).find(
    (one) => (one.props as { readonly role?: string }).role === "status",
  );
  const [said] = walk(zone?.props.children);
  return { zone: zone?.key ?? null, said: said?.key ?? null };
}

describe("le coffre d'une quête pris", () => {
  it("un coffre qui donne de l'énergie la montre et la dit", () => {
    const taken = { sugar: 0, bricks: 0, proteins: 0, energy: 2, boosts: 0 };
    for (const [lang, name] of [
      ["fr", "Énergie\u00A0: +2"],
      ["en", "Energy: +2"],
    ] as const) {
      const html = renderToStaticMarkup(
        createElement(HeroTasks, { state, lang, onClaim: () => null, taken, takes: 1 }),
      );
      const zone = html.slice(html.indexOf('role="status"'));
      expect(zone).toMatch(
        new RegExp(`aria-label="${name.replace("+", "\\+")}"[^>]*><svg[^>]*icon-energy`),
      );
      expect(zone).toMatch(/icon-energy.*<\/svg>\+2<\/span>/);
    }
  });

  it("deux coffres pareils de suite : le second est annoncé aussi", () => {
    const event = { type: "chestOpened", at: 0, index: 0, challenge: false, loot: { sugar: 80 } };
    let ok = true;
    const send = () => ({ ok, events: [event], error: "locked" }) as unknown as OrderResult;
    const view = mountLive(HeroesView, {
      state,
      lang: "fr",
      view: "chests",
      send,
      onView: () => undefined,
    });
    const home = (): Home => {
      const found = (walk(view.tree()) as ReactElement<Home>[]).find((one) => one.props.onClaim);
      if (found === undefined) throw new Error("page d'arrivée absente");
      return found.props;
    };
    home().onClaim?.(0);
    const first = voice(home());
    home().onClaim?.(1);
    const second = voice(home());
    expect(first.said).not.toBeNull();
    expect(second.said).not.toBeNull();
    expect(second.said).not.toBe(first.said);
    expect([first.zone, second.zone]).toEqual([null, null]);
    ok = false;
    home().onClaim?.(2);
    expect(voice(home()).said).toBeNull();
  });
});
