import { createPlayer, DAY_MS } from "@o27/core";
import type * as React from "react";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import type { FeedAttack, Feeds } from "../game/community";
import { mountLive } from "../game/liveHooks.fixture";
import { fillText, translate } from "../game/text";
import { FeedsPanel } from "./FeedsPanel";
import { walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  const { liveHooks } = await import("../game/liveHooks.fixture");
  return { ...real, ...liveHooks(real) };
});

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 12 * DAY_MS;
const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });

const attack: FeedAttack = {
  id: "00000000-0000-4000-8000-000000000001",
  attackerSlot: 40,
  attackerName: "Vibrion",
  defenderSlot: 5,
  defenderName: "Amande",
  attackerBanner: "a",
  defenderBanner: "b",
  arrivesAt: NOW + DAY_MS,
  resolveAt: NOW + DAY_MS,
  status: "pending",
  summary: null,
  battle: null,
  mine: false,
  aimed: false,
  helping: false,
  helpers: [],
};
const feeds: Feeds = { attacks: [attack], spies: [] };

type Any = ReactElement<Record<string, unknown>>;

function open() {
  type Props = Parameters<typeof FeedsPanel>[0];
  const props = {
    ...{ state: base, lang: "fr" as const },
    onRefresh: () => undefined,
    onOrder: () => true,
    onOpenBattle: () => undefined,
  };
  const live = mountLive<Props>(FeedsPanel, { ...props, feeds });
  const children = (): Any[] => {
    const tree = live.tree() as Any;
    return tree.props.children as Any[];
  };
  const list = children()[0];
  (list?.props.onDefend as (one: FeedAttack) => void)(attack);
  return {
    give: (next: Feeds | null) => {
      live.set({ ...props, feeds: next });
    },
    sheet: () =>
      children()[1]?.props.props as { over: string | null; attack: FeedAttack } | undefined,
    said: () =>
      walk(children()[0])
        .map((one) => (one as Any).props.children)
        .filter((one) => typeof one === "string"),
  };
}

describe("la fiche de renfort ouverte depuis les fils", () => {
  it("une lecture ratée laisse la fiche de renfort ouverte", () => {
    const page = open();
    expect(page.sheet()?.attack.id).toBe(attack.id);
    page.give(null);
    expect(page.sheet()?.attack.id).toBe(attack.id);
    expect(page.said()).toContain(translate("fr", "feed.offline"));
    page.give(feeds);
    expect(page.sheet()?.attack.id).toBe(attack.id);
    expect(page.said()).not.toContain(translate("fr", "feed.offline"));
  });

  it("une attaque rappelée éteint la fiche de renfort et dit pourquoi", () => {
    const page = open();
    expect(page.sheet()?.over).toBeNull();
    page.give({ ...feeds, attacks: [{ ...attack, status: "cancelled" }] });
    expect(page.sheet()?.over).toBe(
      fillText(translate("fr", "feed.cancelled"), { a: "Vibrion", d: "Amande" }),
    );
  });
});
