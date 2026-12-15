// Le héros du tournoi (ADR 0111, décision 11) : « un peu comme le chien de compagnie de l'homme,
// il ajoute des dégats des stats et des bonus ». Ses bonus restent ; il combat aussi comme une unité.
import { BALANCE, TOURNAMENT } from "@o27/data";
import type { GeneFamily } from "@o27/data";
import { describe, expect, it } from "vitest";
import { heroUnit, tournamentEntry } from "./tournament-entry";
import { apexPlayer } from "./tournament.fixture";
import type { Companion } from "./types";

const HERO = TOURNAMENT.hero;
const SYMBIOSOME = BALANCE.apex.allBuildingsLevel;

function companion(species: number, genes: Partial<Record<GeneFamily, number>>): Companion {
  return {
    species,
    genes: { metabolism: 0, predation: 0, mobility: 0, resilience: 0, ...genes },
  };
}

/** L'espèce dont la famille de prédilection est celle-ci. */
function speciesFor(family: GeneFamily): number {
  return BALANCE.companion.species.findIndex((entry) => entry.affinity === family);
}

describe("le héros comme unité du tournoi", () => {
  it("n'existe pas sans compagnon", () => {
    const state = apexPlayer({ companion: null });
    expect(heroUnit(state)).toBeNull();
    expect(tournamentEntry(state)?.hero).toBeNull();
  });

  it("jeune, il ne compte que le Symbiosome, moitié en attaque, moitié en défense", () => {
    const state = apexPlayer({ companion: companion(0, {}) });
    const base = SYMBIOSOME * HERO.perSymbiosomeLevel;
    expect(heroUnit(state)).toEqual({
      attack: Math.floor((base * HERO.forms.young.attackPercent) / 100),
      defense: Math.floor((base * HERO.forms.young.defensePercent) / 100),
    });
  });

  it("grandit avec chaque gène partagé", () => {
    const total = (genes: number) => {
      const unit = heroUnit(apexPlayer({ companion: companion(0, { metabolism: genes }) }));
      return (unit?.attack ?? 0) + (unit?.defense ?? 0);
    };
    expect(total(1)).toBeGreaterThan(total(0));
    expect(total(3)).toBeGreaterThan(total(1));
    expect(total(5)).toBeGreaterThan(total(3));
  });

  it("sa forme règle le partage : la prédation frappe, la résilience tient", () => {
    const fierce = heroUnit(apexPlayer({ companion: companion(0, { predation: 5 }) }));
    const sturdy = heroUnit(apexPlayer({ companion: companion(1, { resilience: 5 }) }));
    expect(fierce?.attack ?? 0).toBeGreaterThan(fierce?.defense ?? 0);
    expect(sturdy?.defense ?? 0).toBeGreaterThan(sturdy?.attack ?? 0);
  });

  it("l'espèce dans sa famille de prédilection est plus forte, comme pour ses bonus", () => {
    const genes = { predation: 5 };
    const fond = heroUnit(apexPlayer({ companion: companion(speciesFor("predation"), genes) }));
    const other = heroUnit(apexPlayer({ companion: companion(speciesFor("mobility"), genes) }));
    expect(fond?.attack).toBe(
      Math.floor(((other?.attack ?? 0) * BALANCE.companion.affinityPercent) / 100),
    );
  });

  it("garde ses bonus : l'entrée a plus d'attaque avec un héros de prédation", () => {
    const without = tournamentEntry(apexPlayer({ companion: null }));
    const withHero = tournamentEntry(apexPlayer({ companion: companion(2, { predation: 5 }) }));
    expect(withHero?.attackPercent ?? 0).toBeGreaterThan(without?.attackPercent ?? 0);
    expect(withHero?.hero).toEqual(
      heroUnit(apexPlayer({ companion: companion(2, { predation: 5 }) })),
    );
  });
});
