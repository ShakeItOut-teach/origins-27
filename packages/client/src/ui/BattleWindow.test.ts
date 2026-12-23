import { DAY_MS, createPlayer } from "@o27/core";
import type { Battle, PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { BattleNames } from "../game/battleReport";
import type { BattleReport } from "../game/reportText";
import { BattleWindow } from "./BattleWindow";

vi.mock("./LazyBattleSheet", async () => ({
  BattleSheet: (await import("./BattleSheet")).BattleSheet,
}));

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

function render(state: PlayerState, names?: BattleNames): string {
  return renderToStaticMarkup(
    createElement(BattleWindow, {
      state,
      lang: "fr",
      report: fromFeed,
      names,
      onClose: noop,
      onOrder: () => true,
      onOpenOrganelle: noop,
    }),
  );
}

describe("un combat ouvert hors des Récits", () => {
  it("lu dans le fil, sans rapport du joueur : le même rapport, qui ne parle pas du butin qu'il ignore", () => {
    const html = render(createPlayer(7, SEASON, NOW));
    expect(html).toContain('data-testid="battle-sheet"');
    expect(html).not.toContain('data-testid="battle-spoils"');
    expect(html).not.toMatch(/butin/i);
    expect(html).not.toContain('data-testid="story-next"');
  });

  it("entre deux autres joueurs : leurs noms et des icônes, la phrase seulement à voix haute (G-60)", () => {
    const title = "Ragophe a pris le dessus sur Limule";
    const names = { attacker: "Ragophe", defender: "Limule", title };
    const html = render(createPlayer(7, SEASON, NOW), names);
    const head = /<span[^>]*data-testid="battle-title"[^>]*>.*?>Limule</.exec(html)?.[0] ?? "";
    expect(head).toContain(`aria-label="${title}"`);
    expect(head).toContain(">Ragophe<");
    expect(head).toContain(">Limule<");
    expect(html.replaceAll(/aria-label="[^"]*"/g, "")).not.toContain(title);
    expect(html).not.toContain('data-testid="legend"');
  });
});

describe("le combat que le joueur garde", () => {
  it("sa propre attaque ouverte depuis le fil retrouve le rapport daté du retour", () => {
    const foeAt = { x: 3, y: 4 };
    const kept = {
      ...fromFeed,
      at: fromFeed.at + 40_000,
      sugar: 12_000_000,
      battle: { ...battle, foeAt },
    };
    const player = createPlayer(7, SEASON, NOW);
    const html = render({
      ...player,
      reports: [{ ...kept, at: kept.at + 5_000, sugar: 7_000_000 }, kept],
    });
    expect(html).toMatch(/data-testid="battle-spoils".*?>\+12</);
    expect(html).toContain('data-testid="battle-foe-at"');
    expect(html).toContain('data-testid="story-next"');
    const stronger = { ...battle, attacker: { ...battle.attacker, total: 90 } };
    for (const other of [
      { ...kept, at: fromFeed.at - 1 },
      { ...kept, battle: stronger },
      { ...kept, who: "o:13" },
    ])
      expect(render({ ...player, reports: [other] })).not.toContain('data-testid="battle-spoils"');
  });

  it("son propre rapport s'ouvre avec le bilan du pillage qu'il a gardé (ADR 0168)", () => {
    const kept = { ...fromFeed, sugar: 12_000_000 };
    const html = render({ ...createPlayer(7, SEASON, NOW), reports: [kept] });
    expect(html).toContain('data-testid="battle-sheet"');
    expect(html).toMatch(/data-testid="battle-spoils".*?>\+12</);
  });
});
