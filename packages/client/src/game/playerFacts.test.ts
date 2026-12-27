import { bannerOf, rivalName, seenOrganisms, seasonDay, withCrowd } from "@o27/core";
import type { HumanCard, PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { humanCard } from "./human.fixture";
import { allied } from "./neighbours.fixture";
import { playerFacts } from "./playerFacts";
import { NO_LOOK, playerLook } from "./playerLook";

const state = allied();
const GUEST = 503;

const at = (tier: number, ...cards: HumanCard[]): PlayerState => ({
  ...withCrowd(state, { cards }),
  tier,
});

const known: HumanCard = { ...humanCard(12, "krk"), zone: 1, x: 31, y: -44 };

describe("ce que la fiche d'un joueur dit de lui (ADR 0193)", () => {
  it("un nom choisi garde son espèce à côté ; sans nom choisi, rien de plus", () => {
    const named = { ...known, name: "Mirtal", species: "Lycocaris pelagica" };
    expect(playerFacts(at(9, named), 12)).toMatchObject({
      name: "Mirtal",
      species: "Lycocaris pelagica",
    });
    expect(playerFacts(at(9, known), 12).species).toBeNull();
  });

  it("son nom, son portrait, sa zone, sa case et sa bannière viennent de sa vitrine", () => {
    const facts = playerFacts(at(9, known), 12);
    expect(facts).toEqual({
      name: "Ragophe",
      species: null,
      human: true,
      look: playerLook(at(9, known), "o:12"),
      place: { zone: 1, x: 31, y: -44 },
      banner: "krk",
    });
  });

  it("avant l'océan, ni zone ni case ; avant les alliances, pas de bannière (F-03)", () => {
    const shown = [4, 5, 6, 8, 9].map((tier) => {
      const { place, banner } = playerFacts(at(tier, known), 12);
      return [tier, place !== null, banner !== null];
    });
    expect(shown).toEqual([
      [4, false, false],
      [5, false, false],
      [6, true, false],
      [8, true, false],
      [9, true, true],
    ]);
  });

  it("un organisme simulé a tout ce qu'a un joueur, sauf le mot « humain »", () => {
    const facts = playerFacts(state, 12);
    const cell = seenOrganisms(state, seasonDay(state, state.now)).find(({ slot }) => slot === 12);
    expect(facts).toMatchObject({
      name: rivalName(state, "o:12"),
      human: false,
      banner: bannerOf(state.worldSeed, 12),
      place: { x: cell?.x, y: cell?.y, zone: cell?.zone },
    });
  });

  it("un joueur sans bannière n'a pas celle de l'organisme dont il tient la place", () => {
    expect(playerFacts(at(9, { ...known, banner: null }), 12).banner).toBeNull();
  });

  it("un invité dont on n'a pas la vitrine : ni nom, ni visage, ni lieu, ni bannière", () => {
    expect(playerFacts(at(12), GUEST)).toEqual({
      name: null,
      species: null,
      human: false,
      look: NO_LOOK,
      place: null,
      banner: null,
    });
  });

  it("rien d'autre ne sort de la vitrine : ni bouclier, ni visite, ni scores (B-18)", () => {
    const facts = playerFacts(at(12, { ...known, shield: state.now + 9e6, seenAt: 4242 }), 12);
    expect(Object.keys(facts).sort()).toEqual([
      "banner",
      "human",
      "look",
      "name",
      "place",
      "species",
    ]);
    expect(JSON.stringify(facts)).not.toMatch(/4242|shield|scores|given|tier/);
  });
});
