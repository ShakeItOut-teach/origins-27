import { describe, expect, it } from "vitest";
import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { sheetOffer } from "./sheetOffer";

/** Un joueur du chapitre III (avant la file), le Réticulum en chantier. */
function building(tier: number): PlayerState {
  const base = createPlayer(1, 0, 1000);
  return {
    ...base,
    tier,
    construction: { organelle: "ribosome", toLevel: 1, endsAt: 60_000, helped: false },
  };
}

describe("le bas de la fiche d'un organite pendant un chantier", () => {
  it("avant la file : la fiche du Noyau garde son prix et son bouton, éteint", () => {
    const state = building(2);
    expect(state.tier).toBeLessThan(BALANCE.buildQueue.tier);
    expect(sheetOffer(state, "nucleus", true)).toEqual({ offers: true, held: true, maxed: false });
  });

  it("la fiche de l'organite en chantier ne redit pas un prix éteint", () => {
    expect(sheetOffer(building(2), "ribosome", true).offers).toBe(false);
  });

  it("la file ouverte et libre : rien d'éteint, le bouton met en file", () => {
    const state = building(BALANCE.buildQueue.tier);
    expect(sheetOffer(state, "nucleus", true)).toEqual({ offers: true, held: false, maxed: false });
  });

  it("aucun chantier : le prix et le bouton, allumés", () => {
    const state = { ...building(2), construction: null };
    expect(sheetOffer(state, "nucleus", true)).toEqual({ offers: true, held: false, maxed: false });
  });
});
