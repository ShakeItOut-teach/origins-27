import { DAY_MS, crisisOf, createPlayer, netRate, partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TroopSummary } from "./TroopSummary";

/**
 * L'alerte de famine, en tête du Centrosome (ADR 0096) : elle lit le gain net du moteur, crise
 * de saison comprise (règle F-01), et ne parle que s'il est négatif.
 */
const T0 = 1_800_000_000_000;
const CRISIS_DAY = T0 + (BALANCE.crisis.day - 1) * DAY_MS + 3_600_000;
const CALM_DAY = T0 + 2 * DAY_MS;

/**
 * Un joueur du palier de la crise, assez fort (organites au niveau 20, 400 gardiennes) pour être
 * en tête du classement : la crise frappe les premiers ; les derniers y gagnent même un peu
 * (`core/src/crisis.ts`). Les chasseuses, elles, font varier l'entretien.
 */
function player(now: number, hunters: number): PlayerState {
  const base = createPlayer(7, T0, now, { worldSeed: 27, slot: 4 });
  const organelles = Object.fromEntries(
    ORGANELLE_IDS.map((id) => [id, 20]),
  ) as PlayerState["organelles"];
  return {
    ...base,
    tier: BALANCE.crisis.tier,
    organelles,
    troops: partyOf({ guardian: 400, hunter: hunters }),
  };
}
const summary = (state: PlayerState): string =>
  renderToStaticMarkup(createElement(TroopSummary, { state, lang: "fr" }));

/** Le plus petit nombre de chasseurs qui fait passer le gain net sous zéro pendant la crise. */
function tipping(): number {
  for (let n = 1; n < 10_000; n++) if (netRate(player(CRISIS_DAY, n), "sugar") < 0) return n;
  throw new Error("jamais de famine");
}

describe("l'alerte de famine du Centrosome", () => {
  it("la crise de saison peut, seule, faire manger plus qu'on ne produit : l'alerte le dit", () => {
    expect(crisisOf(player(CRISIS_DAY, 0))?.percent ?? 0).toBeLessThan(0);
    const n = tipping();
    // Les mêmes cellules, hors crise, mangent moins que la production : c'est la crise qui fait la famine.
    expect(netRate(player(CALM_DAY, n), "sugar")).toBeGreaterThan(0);
    expect(summary(player(CRISIS_DAY, n))).toContain('data-testid="starving"');
    expect(summary(player(CALM_DAY, n))).not.toContain('data-testid="starving"');
  });

  it("tant que la production couvre l'entretien, pas d'alerte", () => {
    expect(summary(player(CRISIS_DAY, 1))).not.toContain('data-testid="starving"');
    expect(summary(player(CALM_DAY, 1))).not.toContain('data-testid="starving"');
  });
});
