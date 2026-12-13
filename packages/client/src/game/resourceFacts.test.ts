import { capacity, createPlayer } from "@o27/core";
import { describe, expect, it } from "vitest";
import { resourceFacts } from "./resourceFacts";

const at = (tier: number) => ({ ...createPlayer(1, 0, 1000), tier });

describe("la fiche d'une ressource (retour du 13/12/2026)", () => {
  it("dit ce qu'on a et ce que la réserve peut garder", () => {
    const state = at(4);
    const facts = resourceFacts(state, "sugar");
    expect(facts.amount).toBe(state.resources.sugar);
    expect(facts.cap).toBe(capacity(state, "sugar"));
    expect(facts.keepers).toEqual(["vacuole"]);
  });

  it("dit quels organites en donnent plus, seulement ceux qui existent déjà", () => {
    expect(resourceFacts(at(1), "sugar").makers).toContain("mitochondrion");
    expect(resourceFacts(at(4), "bricks").makers).toContain("ribosome");
    for (const id of resourceFacts(at(1), "sugar").makers) {
      expect(["mitochondrion"]).toContain(id);
    }
  });

  it("dit où la trouver, au fil des paliers, sans parler de ce qui n'est pas débloqué", () => {
    expect(resourceFacts(at(0), "sugar").ways).toEqual(["resource.way.tap"]);
    expect(resourceFacts(at(3), "sugar").ways).toContain("resource.way.deposit");
    expect(resourceFacts(at(3), "proteins").ways).not.toContain("resource.way.hunt");
    expect(resourceFacts(at(4), "proteins").ways).toContain("resource.way.hunt");
    expect(resourceFacts(at(4), "bricks").ways).toContain("resource.way.chest");
    expect(resourceFacts(at(4), "proteins").ways).not.toContain("resource.way.deposit");
  });
});
