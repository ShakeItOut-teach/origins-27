import { DAY_MS, createPlayer } from "@o27/core";
import type { Battle, PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { BattleReport } from "../game/reportText";
import { BattleWindow } from "./BattleWindow";

// Les deux fenêtres se chargent à la demande (F-15) : ici, tout de suite, pour lire leur choix.
vi.mock("./OnDemandViews", async () => ({
  BattleSheet: (await import("./BattleSheet")).BattleSheet,
  StoryReader: (await import("./StoryReader")).StoryReader,
}));

/** Un combat ouvert hors des Récits (ADR 0144) : raconté seulement si le joueur en garde le rapport. */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS;
const noop = (): void => undefined;

const battle: Battle = {
  mine: "attacker",
  attacker: {
    troops: [{ troop: "hunter", count: 4, each: 20, strong: false, lost: 0 }],
    lines: [],
    total: 80,
    lossPercent: 0,
  },
  defender: { troops: [], lines: [], total: 40, lossPercent: null },
  attackerWon: true,
  kind: null,
};

// Le fil de l'alliance refait le combat sans en connaître le butin.
const fromFeed: BattleReport = {
  at: NOW - 60_000,
  kind: "raid",
  won: true,
  who: "o:12",
  sugar: 0,
  bricks: 0,
  proteins: 0,
  lost: 0,
  troops: 0,
  battle,
};

function render(state: PlayerState): string {
  return renderToStaticMarkup(
    createElement(BattleWindow, {
      state,
      lang: "fr",
      report: fromFeed,
      names: undefined,
      onClose: noop,
      onOrder: () => true,
      onOpenOrganelle: noop,
    }),
  );
}

describe("un combat ouvert hors des Récits", () => {
  it("lu dans le fil, sans rapport du joueur : le rapport entier, jamais un récit « sans butin »", () => {
    const html = render(createPlayer(7, SEASON, NOW));
    expect(html).toContain('data-testid="battle-sheet"');
    expect(html).not.toContain("sans butin");
    expect(html).not.toContain('data-testid="story-reader"');
  });
});
