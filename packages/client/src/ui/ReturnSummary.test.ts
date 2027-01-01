import { MICRO } from "@o27/core";
import type { AbsenceSummary } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ReturnSummary } from "./ReturnSummary";

/**
 * La petite fenêtre du retour (demande du propriétaire du 11/12/2026) : l'état des troupes et
 * les ressources gagnées et perdues pendant l'absence, avec un seul bouton, « Continuer ».
 */
const zeroTroops = Object.fromEntries(
  TROOP_IDS.map((id) => [id, { home: 0, away: 0, lost: 0 }]),
) as AbsenceSummary["troops"];

const summary: AbsenceSummary = {
  since: 0,
  elapsedMs: 3 * 3_600_000,
  gained: { sugar: 120 * MICRO, bricks: 30 * MICRO, proteins: 0 },
  lost: { sugar: 150 * MICRO, bricks: 0, proteins: 0 },
  constructionsDone: [{ organelle: "mitochondrion", level: 2 }],
  tiersReached: [6],
  expeditionsBack: 0,
  attacksRepelled: 0,
  attacksSuffered: 1,
  raidsWon: 0,
  raidsLost: 0,
  escortsFought: 0,
  troopsStarved: 3,
  troops: { ...zeroTroops, hunter: { home: 4, away: 2, lost: 1 } },
  lostOther: 0,
};

const render = (tier: number, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(
    createElement(ReturnSummary, { summary, tier, lang, onContinue: () => undefined }),
  );

const testIds = (html: string): string[] =>
  [...html.matchAll(/data-testid="([^"]+)"/g)].map((match) => match[1] ?? "");

describe("le bilan du retour", () => {
  it("une fenêtre, la durée, et un seul bouton : « Continuer »", () => {
    const html = render(9);
    expect(html).toContain('role="dialog"');
    expect(html).toContain("Pendant votre absence");
    expect(html).toMatch(/data-testid="return-away"[^>]*>[^<]*3 h/);
    // Le fond qui ferme d'un toucher est hors de la fenêtre : dedans, un seul bouton.
    expect(html.split('role="dialog"')[1]?.match(/<button/g)).toHaveLength(1);
    expect(html).toMatch(/data-testid="return-continue"[^>]*>Continuer</);
  });

  it("chaque ressource : gagné, perdu, et le net, signe compris", () => {
    const html = render(9);
    expect(html).toMatch(/data-testid="return-resource-sugar".*\+120.*−150.*−30/);
    expect(html).toMatch(/data-testid="return-resource-bricks".*\+30.*0.*\+30/);
    expect(html).toContain("Gagné");
    expect(html).toContain("Perdu");
  });

  it("les cellules par sorte : à la maison, en route, perdues au combat", () => {
    const html = render(9);
    expect(html).toMatch(/data-testid="return-troop-hunter".*4.*2.*1/);
    expect(testIds(html)).toContain("return-starved");
    expect(testIds(html)).not.toContain("return-lost-other");
  });

  it("ce qui s'est passé : chantier fini, palier atteint, attaque subie", () => {
    const ids = testIds(render(9));
    expect(ids).toContain("return-built-mitochondrion");
    expect(ids).toContain("return-tier-6");
    expect(ids).toContain("return-count-suffered");
  });

  it("au début du jeu, rien d'une mécanique pas encore débloquée (règle F-03)", () => {
    const ids = testIds(render(1));
    expect(ids).toContain("return-resource-sugar");
    expect(ids).toContain("return-resource-bricks");
    expect(ids).not.toContain("return-resource-proteins");
    expect(ids.some((id) => id.startsWith("return-troop"))).toBe(false);
    expect(ids).not.toContain("return-starved");
    expect(ids).not.toContain("return-count-suffered");
  });

  it("en anglais aussi", () => {
    const html = render(9, "en");
    expect(html).toContain("While you were away");
    expect(html).toContain("Continue");
  });
});
