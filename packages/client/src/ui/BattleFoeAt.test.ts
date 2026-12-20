import { DAY_MS, createPlayer } from "@o27/core";
import type { Battle, PlayerState, Report } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { BattleFoeAt } from "./BattleFoeAt";
import { BattleSheet } from "./BattleSheet";
import { JournalSheet } from "./JournalSheet";
import { clearMapFocus, requestMapFocus } from "../game/mapFocus";
import { MoveMarks } from "./MoveMarks";
import { storyOf } from "../game/story";
import { storyLines } from "../game/storyText";

/**
 * Le rapport d'un combat dit où était l'autre camp à l'instant du combat (ADR 0063), et offre
 * « Voir sur la carte ». Un rapport d'avant, sans case, reste comme avant.
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS;

const side = { troops: [], lines: [], total: 10, lossPercent: 0 };
const fought: Battle = {
  mine: "defender",
  attacker: side,
  defender: side,
  attackerWon: true,
  kind: null,
};

function player(reports: readonly Report[]): PlayerState {
  return { ...createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 }), reports };
}

function report(battle: Battle): Report & { readonly battle: Battle } {
  const base = { at: NOW - 60_000, who: "o:12", sugar: 0, bricks: 0, proteins: 0, lost: 0 };
  return {
    ...base,
    kind: battle.mine === "attacker" ? "raid" : "defense",
    won: false,
    troops: 0,
    battle,
  };
}

const noop = (): void => undefined;

afterEach(() => {
  clearMapFocus();
});

describe("la case de l'autre camp dans le rapport", () => {
  it("attaqué : le rapport dit où était l'attaquant, et offre de le voir sur la carte", () => {
    const html = renderToStaticMarkup(
      createElement(BattleFoeAt, {
        lang: "fr",
        battle: { ...fought, foeAt: { x: 12, y: -40 } },
        at: NOW,
        onClose: noop,
      }),
    );
    expect(html).toContain("Où était l’attaquant au moment du combat : 12 E · 40 N");
    expect(html).toContain('data-testid="battle-foe-show"');
    expect(html).toContain("Voir sur la carte");
  });

  it("attaquant : le rapport dit où était la cible", () => {
    const html = renderToStaticMarkup(
      createElement(BattleFoeAt, {
        lang: "en",
        battle: { ...fought, mine: "attacker", foeAt: { x: -3, y: 7 } },
        at: NOW,
        onClose: noop,
      }),
    );
    expect(html).toContain("Where the target was at the time of the fight: 3 W · 7 S");
  });

  it("un rapport d'avant, sans case, ne montre rien de plus", () => {
    const html = renderToStaticMarkup(
      createElement(BattleFoeAt, { lang: "fr", battle: fought, at: NOW, onClose: noop }),
    );
    expect(html).toBe("");
  });

  it("le rapport entier la montre, mais pas un combat entre deux autres joueurs", () => {
    const shown = report({ ...fought, foeAt: { x: 12, y: -40 } });
    const state = player([shown]);
    const own = renderToStaticMarkup(
      createElement(BattleSheet, { state, lang: "fr", report: shown, onClose: noop }),
    );
    expect(own).toContain('data-testid="battle-foe-at"');
    const others = renderToStaticMarkup(
      createElement(BattleSheet, {
        state,
        lang: "fr",
        report: shown,
        onClose: noop,
        names: { attacker: "A", defender: "B", title: "A contre B" },
      }),
    );
    expect(others).not.toContain('data-testid="battle-foe-at"');
  });

  it("le récit la dit dès l'approche, et le journal ouvre ce récit (ADR 0144)", () => {
    const shown = report({ ...fought, foeAt: { x: 12, y: -40 } });
    const state = player([shown, report(fought)]);
    const html = renderToStaticMarkup(
      createElement(JournalSheet, { state, lang: "fr", seen: 0, onClose: noop }),
    );
    expect(html.match(/data-testid="journal-battle"/g)).toHaveLength(2);
    const story = storyOf(state, shown, shown.battle);
    const lines = storyLines("fr", state, shown, story, "approach");
    expect(lines).toContain("Attaquant en 12 E · 40 N");
  });

  it("la carte marque la case demandée par le rapport", () => {
    const state = player([]);
    const marks = () =>
      renderToStaticMarkup(
        createElement(MoveMarks, {
          state,
          camera: { x: 12, y: -40, span: 20 },
          aspect: 1,
          lang: "fr",
          picked: null,
          waters: [],
          named: false,
        }),
      );
    expect(marks()).not.toContain('data-testid="foe-mark"');
    requestMapFocus({ x: 12, y: -40 });
    expect(marks()).toContain('data-testid="foe-mark"');
  });
});
