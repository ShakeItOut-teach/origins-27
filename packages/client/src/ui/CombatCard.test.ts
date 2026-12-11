import { DAY_MS, MICRO, createPlayer } from "@o27/core";
import type { Battle } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CombatReport } from "../game/combatQueue";
import { CombatCard } from "./CombatCard";

/**
 * La carte courte d'un combat, qui s'ouvre seule (demande du propriétaire du 11/12/2026) :
 * l'issue et qui était en face, les cellules perdues, le butin, « Voir le détail », « Suivant ».
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS;
const state = { ...createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 }), tier: 9 };
const side = { troops: [], lines: [], total: 10, lossPercent: 0 };
const battle: Battle = {
  mine: "attacker",
  attacker: side,
  defender: side,
  attackerWon: true,
  kind: null,
};

function card(report: Partial<CombatReport>, over: Partial<Parameters<typeof CombatCard>[0]> = {}) {
  return renderToStaticMarkup(
    createElement(CombatCard, {
      state,
      lang: "fr",
      report: {
        at: NOW,
        kind: "raid",
        won: true,
        who: "o:12",
        sugar: 0,
        bricks: 0,
        proteins: 0,
        lost: 0,
        troops: 0,
        ...report,
      },
      boosts: 0,
      more: false,
      onDetail: () => undefined,
      onNext: () => undefined,
      ...over,
    }),
  );
}

const testIds = (html: string): string[] =>
  [...html.matchAll(/data-testid="([^"]+)"/g)].map((match) => match[1] ?? "");

describe("la carte d'un combat", () => {
  it("une attaque gagnée : victoire, contre qui, les pertes et le butin en plus", () => {
    const html = card({ sugar: 45 * MICRO, troops: 3, battle });
    expect(html).toContain('role="dialog"');
    expect(html).toContain("Victoire");
    expect(html).toContain("Attaque réussie contre");
    expect(html).toMatch(/data-testid="combat-card-losses"[^>]*>.*Cellules perdues.*3/);
    expect(html).toMatch(/data-testid="combat-card-loot-sugar".*\+45/);
    expect(html).toContain("Butin rapporté");
  });

  it("une attaque subie : défaite, ce qui a été pillé, en moins", () => {
    const html = card({ kind: "defense", won: false, bricks: 7 * MICRO });
    expect(html).toContain("Défaite");
    expect(html).toContain("vous a pillé");
    expect(html).toContain("Ressources pillées");
    expect(html).toMatch(/data-testid="combat-card-loot-bricks"[^>]*>.*−7/);
  });

  it("une attaque repoussée : ni butin ni pillage", () => {
    const html = card({ kind: "defense", won: true });
    expect(html).toContain("Victoire");
    expect(testIds(html).filter((id) => id.startsWith("combat-card-loot"))).toEqual([]);
  });

  it("« Voir le détail » seulement quand le combat a son détail", () => {
    expect(testIds(card({ battle }))).toContain("combat-card-detail");
    expect(testIds(card({}, { onDetail: null }))).not.toContain("combat-card-detail");
  });

  it("« Suivant » s'il en reste, sinon « Fermer »", () => {
    expect(card({}, { more: true })).toMatch(/data-testid="combat-card-next"[^>]*>Suivant</);
    expect(card({})).toMatch(/data-testid="combat-card-next"[^>]*>Fermer</);
  });

  it("dit les accélérateurs gagnés contre un nouvel ennemi", () => {
    expect(card({}, { boosts: 2 })).toMatch(/data-testid="combat-card-boosts"[^>]*>[^<]*\+2/);
    expect(testIds(card({}))).not.toContain("combat-card-boosts");
  });

  it("en anglais aussi", () => {
    const html = renderToStaticMarkup(
      createElement(CombatCard, {
        state,
        lang: "en",
        report: {
          at: NOW,
          kind: "raid",
          won: false,
          who: "o:12",
          sugar: 0,
          bricks: 0,
          proteins: 0,
          lost: 0,
          troops: 1,
        },
        boosts: 0,
        more: true,
        onDetail: null,
        onNext: () => undefined,
      }),
    );
    expect(html).toContain("Defeat");
    expect(html).toContain("Next");
  });
});
