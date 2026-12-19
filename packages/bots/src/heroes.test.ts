import { createPlayer, newHeroes } from "@o27/core";
import type { Heroes, PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import { collectRewards, heroPreview, nextHeroOrder } from "./heroes";

const T0 = 1_800_000_000_000;
const OWN = { level: 1, stars: 0, absorbed: 0 };

/** Une partie au palier voulu, ses coffres déjà ouverts, avec ces héros. */
function at(tier: number, patch: Partial<Heroes>): PlayerState {
  const state = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  return { ...state, tier, heroes: { ...newHeroes(), chests: 0, arrival: 0, ...patch } };
}

describe("ce que le robot fait de ses héros (ADR 0135)", () => {
  it("il ouvre d'abord ses coffres, dix au plus d'un coup", () => {
    const owned = { "heros-limule": OWN };
    expect(nextHeroOrder(at(0, { chests: 14, owned }))).toEqual({
      type: "openHeroChest",
      count: HEROES.openAtOnce,
    });
    expect(nextHeroOrder(at(0, { chests: 3 }))).toEqual({ type: "openHeroChest", count: 3 });
  });

  it("un nouveau joueur a un héros d'attaque dès les Communs : la Limule mène l'attaque (ADR 0139)", () => {
    const owned = { "heros-limule": OWN, "heros-ammonite": OWN };
    expect(nextHeroOrder(at(0, { owned }))).toEqual({
      type: "assignHero",
      slot: "offense",
      hero: "heros-limule",
    });
  });

  it("il place son héros le plus fort, jamais un héros de mouvement", () => {
    const owned = {
      "heros-bothriolepis": OWN,
      "heros-ammonite": { level: 5, stars: 0, absorbed: 0 },
      // Plus fort que tous, mais de mouvement : le robot se bat, il ne le place pas.
      "heros-ichtyosaure": { level: 20, stars: 3, absorbed: 0 },
    };
    expect(nextHeroOrder(at(0, { owned }))).toEqual({
      type: "assignHero",
      slot: "defense",
      hero: "heros-ammonite",
    });
    const attack = { ...owned, "heros-helicoprion": OWN };
    expect(nextHeroOrder(at(0, { owned: attack }))).toEqual({
      type: "assignHero",
      slot: "offense",
      hero: "heros-helicoprion",
    });
  });

  it("il ne déplace pas un héros mixte de l'autre place", () => {
    const owned = { "heros-tiktaalik": { level: 9, stars: 0, absorbed: 0 } };
    // Le Tiktaalik garde la cellule : la place offensive reste vide plutôt que de le déplacer.
    expect(nextHeroOrder(at(0, { owned, defense: "heros-tiktaalik" }))).toBeNull();
  });

  it("avec l'ambre, il fait monter le héros offensif d'abord, puis le défensif", () => {
    const owned = { "heros-helicoprion": OWN, "heros-bothriolepis": OWN };
    const placed = { owned, offense: "heros-helicoprion", defense: "heros-bothriolepis" } as const;
    const cost = HEROES.rarities.rare.amberPerLevel;
    expect(nextHeroOrder(at(4, { ...placed, amber: cost }))).toEqual({
      type: "levelUpHero",
      hero: "heros-helicoprion",
    });
    // Pas assez pour l'offensif : le défensif, moins cher, passe.
    expect(nextHeroOrder(at(4, { ...placed, amber: cost - 1 }))).toEqual({
      type: "levelUpHero",
      hero: "heros-bothriolepis",
    });
    // Avant le palier du contenu, il garde son ambre.
    expect(nextHeroOrder(at(HEROES.growTier - 1, { ...placed, amber: cost }))).toBeNull();
  });

  it("les ordres des héros passent par l'aperçu, les autres non (ADR 0077)", () => {
    expect(heroPreview({ type: "openHeroChest", count: 1 })).toBe(true);
    expect(heroPreview({ type: "harvest", taps: 1 })).toBe(false);
  });
});

describe("ce que le robot ramasse à chaque connexion", () => {
  it("coffres de récompense, quêtes faites, puis héros ; il s'arrête au premier refus", () => {
    let state = at(0, { chests: 2, owned: { "heros-bothriolepis": OWN } });
    const sent: Order[] = [];
    collectRewards(
      () => state,
      (order) => {
        sent.push(order);
        // Le premier coffre s'ouvre ; le serveur refuserait le suivant.
        if (sent.length > 1) return false;
        state = { ...state, heroes: { ...state.heroes, chests: 0 } };
        return true;
      },
    );
    expect(sent[0]).toEqual({ type: "openHeroChest", count: 2 });
    expect(sent[1]).toEqual({ type: "assignHero", slot: "defense", hero: "heros-bothriolepis" });
    expect(sent).toHaveLength(2);
  });
});
