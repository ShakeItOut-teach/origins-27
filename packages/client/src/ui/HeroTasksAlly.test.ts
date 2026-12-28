import { createPlayer, rivalName } from "@o27/core";
import type { PlayerState, Quest } from "@o27/core";
import type * as React from "react";
import type { ComponentProps, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as gestures from "../game/gestures";
import { mountLive } from "../game/liveHooks.fixture";
import { takeFreshFocus } from "../game/mapFocus";
import { organismName } from "../game/organismName";
import type { Lang } from "../game/text";
import { HeroTasks } from "./HeroTasks";
import { walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const born = createPlayer(7, 0, 1000, { worldSeed: 27, slot: 4 });
const toward = { slot: 212, x: 10, y: 10, fromX: 0, fromY: 0 };

function props(lang: Lang, change: Partial<Quest> = {}): ComponentProps<typeof HeroTasks> {
  const quest: Quest = {
    ...{ id: "nearAlly", target: 6, progress: 2, challenge: false, claimed: false },
    ...{ toward, ...change },
  };
  const state: PlayerState = { ...born, tier: 9, quests: { day: 1, items: [quest] } };
  return { state, lang, taken: null, takes: 0, onClaim: () => null };
}

const tree = (lang: Lang, change: Partial<Quest> = {}) =>
  mountLive(HeroTasks, props(lang, change)).tree() as ReactNode;
const shown = (lang: Lang, change: Partial<Quest> = {}): string =>
  renderToStaticMarkup(tree(lang, change));

function inside(node: unknown, name: string): unknown {
  const found = walk(node).find(({ type }) => typeof type === "function" && type.name === name);
  if (found === undefined) throw new Error(`${name} absent`);
  return mountLive(found.type as (props: unknown) => unknown, found.props).tree();
}

describe("la quête « avancez vers un allié » (ADR 0247)", () => {
  const noted = vi.spyOn(gestures, "noteGesture");
  beforeEach(() => {
    noted.mockReset();
    takeFreshFocus();
  });
  afterEach(() => {
    noted.mockReset();
  });

  it("dit le nombre de cases et le nom, et mène à l'allié sur la carte", () => {
    const name = (lang: Lang) => organismName(lang, rivalName(born, "o:212"));
    expect(name("fr")).not.toBe("");
    expect(shown("fr")).toContain(`<strong>Avancez de 6 cases vers ${name("fr")}</strong>`);
    expect(shown("en")).toContain(`<strong>Move 6 spots closer to ${name("en")}</strong>`);
    expect(shown("fr")).toContain("Voir sur la carte");
    expect(shown("en")).toContain("Show on the map");
  });

  it("finie, elle ne montre plus que son coffre", () => {
    expect(shown("fr", { progress: 6 })).not.toContain('data-testid="quest-ally"');
  });

  it("un invité parti reste un allié", () => {
    const gone = { toward: { ...toward, slot: 503 } };
    expect(shown("fr", gone)).toContain("vers un allié</strong>");
    expect(shown("en", gone)).toContain("closer to an ally</strong>");
  });

  it("le bouton montre l'allié et compte son geste", () => {
    const button = walk(inside(inside(tree("fr"), "TaskList"), "Task")).find(
      (one) => (one.props as { "data-testid"?: string })["data-testid"] === "quest-ally",
    );
    (button?.props as { onClick: () => void }).onClick();
    const focus = takeFreshFocus();
    expect(focus).toEqual({ spot: { x: -115, y: 10 }, marked: true, id: "o:212" });
    expect(noted.mock.calls).toEqual([["questAllyMap"]]);
  });
});
