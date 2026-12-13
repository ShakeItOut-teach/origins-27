import {
  capacity,
  createPlayer,
  loadLoot,
  oceanDeposits,
  placeOffer,
  visiblePlaces,
} from "@o27/core";
import { PLACE_RESOURCE, RESOURCE_IDS } from "@o27/data";
import type { ResourceId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { resourceFacts } from "./resourceFacts";
import { isVisible } from "./unlock";

const at = (tier: number) => ({ ...createPlayer(1, 0, 1000), tier });

/** Le premier palier où un élément d'interface paraît. */
const opening = (id: Parameters<typeof isVisible>[0]): number => {
  for (let tier = 0; tier < 30; tier++) if (isVisible(id, tier)) return tier;
  throw new Error(`${id} ne s'ouvre jamais`);
};

/** Les ressources pour lesquelles la fiche cite un chemin, au palier donné. */
const citing = (tier: number, key: string): ResourceId[] =>
  RESOURCE_IDS.filter((id) => (resourceFacts(at(tier), id).ways as string[]).includes(key));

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

describe("la fiche d'une ressource dit ce que fait le moteur (2e relecture du gardien)", () => {
  it("la goutte : les ressources de ses lieux, telles que le moteur les donne", () => {
    const given = new Set<ResourceId>();
    for (let seed = 1; seed <= 20; seed++) {
      for (const place of visiblePlaces(seed, seed % 7)) given.add(placeOffer(place).resource);
    }
    const tier = opening("map");
    expect(citing(tier, "resource.way.deposit").sort()).toEqual([...given].sort());
  });

  it("l'océan : les ressources de ses gisements, carcasses comprises, et plus la goutte", () => {
    const given = new Set<ResourceId>();
    for (let minute = 0; minute < 30; minute++) {
      for (const deposit of oceanDeposits(7, minute * 60_000, 0)) {
        given.add(PLACE_RESOURCE[deposit.kind]);
      }
    }
    expect(given.has("proteins")).toBe(true);
    const tier = opening("worldMap");
    expect(citing(tier, "resource.way.ocean").sort()).toEqual([...given].sort());
    expect(citing(tier, "resource.way.deposit")).toEqual([]);
    expect(citing(tier - 1, "resource.way.ocean")).toEqual([]);
  });

  it("le pillage : tout ce que le butin peut emporter", () => {
    const loot = loadLoot(1_000_000_000, { sugar: 10, bricks: 10, proteins: 10 });
    const carried = RESOURCE_IDS.filter((id) => loot[id] > 0);
    expect(citing(opening("raid"), "resource.way.raid")).toEqual(carried);
  });

  it("l'organite qui récolte mieux aide toutes les ressources des gisements, protéines comprises", () => {
    const top = at(29);
    for (const resource of RESOURCE_IDS) {
      const gathered = Object.values(PLACE_RESOURCE).includes(resource);
      expect(resourceFacts(top, resource).makers.includes("golgi")).toBe(gathered);
    }
    expect(resourceFacts(top, "proteins").makers).toContain("lysosome");
    expect(resourceFacts(top, "sugar").makers).not.toContain("lysosome");
  });
});
