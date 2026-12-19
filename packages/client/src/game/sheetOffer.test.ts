import { describe, expect, it } from "vitest";
import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { sheetOffer } from "./sheetOffer";

const NOW = 1000;

/** Un joueur au palier donné, la Fabrique en chantier pendant `left` millisecondes encore. */
function building(tier: number, left = 59_000): PlayerState {
  const base = createPlayer(1, 0, NOW);
  return {
    ...base,
    tier,
    construction: { organelle: "ribosome", toLevel: 1, endsAt: NOW + left, helped: false },
  };
}

const beforeQueue = BALANCE.buildQueue.tier - 1;

describe("le bas de la fiche d'un organite pendant un chantier", () => {
  it("avant la file : la fiche du Noyau garde son prix, éteint, et dit quand le suivant part", () => {
    expect(sheetOffer(building(beforeQueue), "nucleus", true)).toEqual({
      offers: true,
      held: true,
      maxed: false,
      queueOpen: false,
      nextIn: 59_000,
    });
  });

  it("le chantier finit maintenant : rien à dire, jamais « dans 0 s »", () => {
    expect(sheetOffer(building(beforeQueue, 0), "nucleus", true).nextIn).toBeNull();
    expect(sheetOffer(building(beforeQueue, -5), "nucleus", true).nextIn).toBeNull();
  });

  it("la fiche de l'organite en chantier ne redit pas un prix éteint", () => {
    expect(sheetOffer(building(beforeQueue), "ribosome", true).offers).toBe(false);
  });

  it("la file ouverte et libre : rien d'éteint, le bouton met en file, rien à attendre", () => {
    expect(sheetOffer(building(BALANCE.buildQueue.tier), "nucleus", true)).toEqual({
      offers: true,
      held: false,
      maxed: false,
      queueOpen: true,
      nextIn: null,
    });
  });

  it("la file ouverte mais pleine : éteint, et c'est la note de la file pleine qui parle", () => {
    const base = building(BALANCE.buildQueue.tier);
    const entry = { organelle: "cilia" as const, toLevel: 1, paid: { sugar: 0, bricks: 0 } };
    const full = {
      ...base,
      buildQueue: Array.from({ length: BALANCE.buildQueue.size }, () => entry),
    };
    const view = sheetOffer(full, "nucleus", true);
    expect(view.held).toBe(true);
    expect(view.nextIn).toBeNull();
  });

  it("aucun chantier : le prix et le bouton, allumés", () => {
    const state = { ...building(beforeQueue), construction: null };
    expect(sheetOffer(state, "nucleus", true)).toEqual({
      offers: true,
      held: false,
      maxed: false,
      queueOpen: false,
      nextIn: null,
    });
  });
});
