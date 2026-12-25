import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TroopTray } from "./TroopTray";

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

const tray = (state: PlayerState, count: number): string =>
  renderToStaticMarkup(
    createElement(TroopTray, {
      state,
      lang: "fr",
      troop: "hunter",
      asked: { count, by: "typed" },
      closed: null,
      onResearch: nothing,
      fieldRef: { current: null },
      onAsked: nothing,
      onLaunch: nothing,
      onOpen: nothing,
      onGo: nothing,
    }),
  );

describe("clavier du téléphone ouvert (F-03, G-13)", () => {
  it("le panneau monte de la hauteur du clavier, en compact", () => {
    const html = tray(player(100_000), 3);
    expect(html).toMatch(/class="troop-tray is-lifted" style="--keyboard:290px"/);
    expect(html).toContain("troop-cost-sugar");
    expect(html).toContain('data-testid="slider-range"');
  });

  it("un refus : ce qui manque et son chemin restent au-dessus du clavier", () => {
    const html = tray(player(0), 10);
    expect(html).toMatch(/data-testid="birth-missing"[^]*?data-testid="train-hunter"/);
    expect(html).toMatch(/data-testid="birth-path-[a-z]+"/i);
  });
});
