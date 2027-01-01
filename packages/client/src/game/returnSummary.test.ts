import { MICRO } from "@o27/core";
import type { AbsenceSummary } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { returnView } from "./returnSummary";

/**
 * Le bilan du retour (demande du propriétaire du 11/12/2026) : les ressources gagnées, perdues
 * et le net, les cellules par sorte, et ce qui s'est passé — rien d'une mécanique pas encore
 * débloquée (règle F-03).
 */
const zeroTroops = Object.fromEntries(
  TROOP_IDS.map((id) => [id, { home: 0, away: 0, lost: 0 }]),
) as AbsenceSummary["troops"];

const busy: AbsenceSummary = {
  since: 0,
  elapsedMs: 3 * 3_600_000,
  gained: { sugar: 120 * MICRO, bricks: 30 * MICRO, proteins: 8 * MICRO },
  lost: { sugar: 150 * MICRO, bricks: 0, proteins: 2 * MICRO },
  constructionsDone: [{ organelle: "mitochondrion", level: 2 }],
  tiersReached: [6],
  expeditionsBack: 2,
  attacksRepelled: 1,
  attacksSuffered: 1,
  raidsWon: 1,
  raidsLost: 0,
  escortsFought: 0,
  troopsStarved: 3,
  troops: { ...zeroTroops, hunter: { home: 4, away: 2, lost: 1 } },
  lostOther: 2,
};

describe("le bilan du retour", () => {
  it("chaque ressource débloquée : gagné, perdu, et le net", () => {
    const view = returnView(busy, 9);
    expect(view.resources).toEqual([
      { id: "sugar", gained: 120 * MICRO, lost: 150 * MICRO, net: -30 * MICRO },
      { id: "bricks", gained: 30 * MICRO, lost: 0, net: 30 * MICRO },
      { id: "proteins", gained: 8 * MICRO, lost: 2 * MICRO, net: 6 * MICRO },
    ]);
  });

  it("les cellules par sorte, sans les sortes toutes à zéro", () => {
    const view = returnView(busy, 9);
    expect(view.troops).toEqual([{ id: "hunter", home: 4, away: 2, lost: 1 }]);
    expect(view.losses).toEqual([
      { id: "starved", key: "return.starved", n: 3 },
      { id: "lost-other", key: "return.lostOther", n: 2 },
    ]);
  });

  it("ce qui s'est passé, sans ce qui vaut zéro", () => {
    const view = returnView(busy, 9);
    expect(view.built).toEqual([{ organelle: "mitochondrion", level: 2 }]);
    expect(view.tiers).toEqual([6]);
    expect(view.counts).toEqual([
      { id: "count-harvests", key: "return.harvests", n: 2 },
      { id: "count-repelled", key: "return.repelled", n: 1 },
      { id: "count-suffered", key: "return.suffered", n: 1 },
      { id: "count-raids-won", key: "return.raidsWon", n: 1 },
    ]);
  });

  it("au début du jeu, l'ATP et les lipides : ni cellules, ni combats (règle F-03)", () => {
    const view = returnView(busy, 1);
    expect(view.resources.map((row) => row.id)).toEqual(["sugar", "bricks"]);
    expect(view.troops).toEqual([]);
    expect(view.losses).toEqual([]);
    expect(view.counts).toEqual([]);
    expect(view.built).toEqual([{ organelle: "mitochondrion", level: 2 }]);
  });

  it("les récoltes rentrées attendent la goutte, les combats attendent les rivaux", () => {
    const atDrop = returnView(busy, 3);
    expect(atDrop.counts).toEqual([{ id: "count-harvests", key: "return.harvests", n: 2 }]);
  });

  it("les renforts engagés, une fois les alliances ouvertes (règle F-03)", () => {
    const helped: AbsenceSummary = { ...busy, escortsFought: 2 };
    expect(returnView(helped, 9).counts).toContainEqual({
      id: "count-escorts",
      key: "return.escorts",
      n: 2,
    });
    expect(returnView(helped, 8).counts.map((line) => line.id)).not.toContain("count-escorts");
  });
});
