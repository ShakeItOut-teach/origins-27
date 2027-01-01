import { MICRO, createPlayer, rankResearchOffer, researchOffer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, EVOLUTION_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { line } from "./facts";
import { costLineIcons, evolutionPriceIcons, rankIcons, shownResources } from "./priceIcons";
import { evolutionBlockReason } from "./researchTree";

/**
 * Les icônes d'un prix pour les légendes (G-60) : celles que `CostLine` montre, dans son ordre,
 * le chronomètre s'il y a une durée ; rien quand l'écran ne montre pas ce prix.
 */
const NOW = Date.UTC(2026, 11, 7, 9, 0);

function player(more: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, NOW - 86_400_000, NOW);
  return {
    ...base,
    boostMs: 0,
    startBoostMs: 0,
    tier: 12,
    organelles: { ...base.organelles, nucleus: 6, reticulum: 4, nursery: 4 },
    resources: { sugar: 90_000 * MICRO, bricks: 90_000 * MICRO, proteins: 900 * MICRO },
    ...more,
  };
}

describe("les icônes d'un prix", () => {
  it("toutes les ressources, ou seulement celles à payer (une seule règle), puis le chronomètre", () => {
    const cost = { sugar: 5 * MICRO, bricks: 0, proteins: 2 * MICRO };
    expect(costLineIcons(cost, true)).toEqual([
      line("sugar"),
      line("bricks"),
      line("proteins"),
      line("time"),
    ]);
    expect(costLineIcons(cost, false)).toEqual([line("sugar"), line("bricks"), line("proteins")]);
    expect(shownResources(cost, true)).toEqual(["sugar", "proteins"]);
    expect(shownResources(cost)).toEqual(["sugar", "bricks", "proteins"]);
  });

  it("une évolution : son prix et sa durée seulement si sa fiche les montre", () => {
    const state = player();
    for (const id of EVOLUTION_IDS) {
      const icons = evolutionPriceIcons(state, "fr", id);
      if (evolutionBlockReason(state, "fr", id) === null) {
        expect(icons).toEqual(costLineIcons(researchOffer(state, id).cost, true));
      } else {
        expect(icons).toEqual([]);
      }
    }
  });

  it("le rang suivant : son prix et sa durée tant qu'il est proposé, l'accélérateur seul pendant sa recherche", () => {
    const state = player();
    expect(rankIcons(state)).toEqual(costLineIcons(rankResearchOffer(state).cost, true));
    const running = { ...state, rankResearch: { rank: 2, endsAt: NOW + 60_000 } };
    expect(rankIcons(running)).toEqual([]);
    const boosted = { ...running, boostMs: 1, tier: BALANCE.boost.tier };
    expect(rankIcons(boosted)).toEqual([line("boost")]);
    const offered = { ...boosted, tier: BALANCE.boost.tier - 1, startBoostMs: 1 };
    expect(rankIcons(offered)).toEqual([]);
  });
});
