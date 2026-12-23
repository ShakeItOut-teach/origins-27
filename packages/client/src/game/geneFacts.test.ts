import { createPlayer } from "@o27/core";
import { BALANCE, MUTATION_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { geneEffectFact, genesLegend } from "./geneFacts";
import { geneGrid } from "./geneGrid";
import { STAT_ICONS } from "./statFacts";
import { signedPercent } from "./researchTree";

const state = { ...createPlayer(7, 0, 0, { worldSeed: 27, slot: 4 }), tier: 2 };

describe("l'effet d'un gène en icône et en chiffre", () => {
  it("chaque gène dit le chiffre que lit le moteur, et la phrase le redit à voix haute", () => {
    for (const lang of ["fr", "en"] as const) {
      for (const id of MUTATION_IDS) {
        const value = signedPercent(lang, BALANCE.mutations[id].percent);
        const fact = geneEffectFact(lang, id);
        expect(fact.parts.at(-1)?.text, id).toBe(value);
        expect(fact.parts, id).toHaveLength(STAT_ICONS[BALANCE.mutations[id].stat].length + 1);
        expect(fact.label, id).toContain(value);
      }
    }
  });

  it("la légende ne nomme que les icônes à l'écran, et la récolte est celle de l'océan", () => {
    const grid = geneGrid(state, []);
    const shown = genesLegend("fr", grid, null);
    expect(shown.map((entry) => entry.text)).toContain("Récolte dans l’océan");
    expect(shown).toHaveLength(4);
    expect(genesLegend("fr", grid, "swarming").length).toBeGreaterThan(4);
  });
});
