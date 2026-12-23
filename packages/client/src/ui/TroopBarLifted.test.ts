import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TroopBar } from "./TroopBar";

vi.mock("../game/useKeyboardRoom", () => ({ useKeyboardRoom: () => 290 }));

const T0 = 1_800_000_000_000;
const nothing = (): void => undefined;

function player(amount: number): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 8,
    troopRank: 2,
    organelles: { ...base.organelles, nursery: 3 },
    resources: { sugar: amount * MICRO, bricks: amount * MICRO, proteins: amount * MICRO },
  };
}

const bar = (state: PlayerState, text: string): string =>
  renderToStaticMarkup(
    createElement(TroopBar, {
      state,
      lang: "fr",
      troop: "hunter",
      asked: { text, by: "typed" },
      fieldRef: { current: null },
      onAsked: nothing,
      onLaunch: nothing,
      onOpenStore: nothing,
    }),
  );

describe("clavier du téléphone ouvert (F-03, G-13)", () => {
  it("clavier ouvert, un refus : ce qui manque prend la place du prix", () => {
    const html = bar(player(0), "10");
    expect(html).toMatch(/data-testid="train-hunter"[^]*?data-testid="missing-brief"/);
    expect(html).not.toContain("troop-cost-sugar");
    expect(html).not.toContain("troop-upkeep");
    expect(html).not.toContain("storage-hint");
  });

  it("un champ vide : « écrivez combien » prend la place du prix", () => {
    const html = bar(player(100_000), "");
    expect(html).toContain('data-testid="count-none"');
    expect(html).not.toContain("troop-cost-sugar");
  });

  it("un nombre payable garde son prix et son entretien", () => {
    const html = bar(player(100_000), "3");
    expect(html).toContain("troop-cost-sugar");
    expect(html).toContain("troop-upkeep");
  });
});
