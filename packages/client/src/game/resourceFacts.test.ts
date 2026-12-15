import {
  advance,
  applyOrder,
  capacity,
  createPlayer,
  gatherOffer,
  loadLoot,
  MICRO,
  oceanDeposits,
  placeOffer,
  tutorialLoot,
  visiblePlaces,
} from "@o27/core";
import { PLACE_RESOURCE, RESOURCE_IDS, TUTORIAL_IDS } from "@o27/data";
import type { ResourceId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { resourceFacts } from "./resourceFacts";
import { translate } from "./text";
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

  it("l'océan : les ressources de ses gisements, carcasses comprises ; la goutte reste citée", () => {
    const given = new Set<ResourceId>();
    for (let minute = 0; minute < 30; minute++) {
      for (const deposit of oceanDeposits(7, minute * 60_000, 0)) {
        given.add(PLACE_RESOURCE[deposit.kind]);
      }
    }
    expect(given.has("proteins")).toBe(true);
    const tier = opening("worldMap");
    expect(citing(tier, "resource.way.ocean").sort()).toEqual([...given].sort());
    // La carte garde la goutte, et ses cellules y récoltent encore (6e relecture du gardien).
    expect(citing(tier, "resource.way.deposit")).toEqual(citing(tier - 1, "resource.way.deposit"));
    expect(citing(tier - 1, "resource.way.ocean")).toEqual([]);
  });

  it("le pillage : tout ce que le butin peut emporter", () => {
    const loot = loadLoot(1_000_000_000, { sugar: 10, bricks: 10, proteins: 10 });
    const carried = RESOURCE_IDS.filter((id) => loot[id] > 0);
    expect(citing(opening("raid"), "resource.way.raid")).toEqual(carried);
    expect(citing(opening("raid") - 1, "resource.way.raid")).toEqual([]);
  });

  it("l'organite qui récolte mieux aide toutes les ressources des gisements, protéines comprises", () => {
    const top = at(29);
    // Ce que le moteur charge sur un gisement de chaque sorte, sans puis avec l'appareil de Golgi.
    const boosted = new Set<ResourceId>();
    for (const deposit of oceanDeposits(7, 0, 0)) {
      const plain = gatherOffer(top, deposit, 0).loot;
      const golgi = gatherOffer(
        { ...top, organelles: { ...top.organelles, golgi: 5 } },
        deposit,
        0,
      ).loot;
      if (golgi > plain) boosted.add(PLACE_RESOURCE[deposit.kind]);
    }
    expect(boosted.has("proteins")).toBe(true);
    for (const resource of RESOURCE_IDS) {
      expect(resourceFacts(top, resource).makers.includes("golgi")).toBe(boosted.has(resource));
    }
    expect(resourceFacts(top, "proteins").makers).toContain("lysosome");
    expect(resourceFacts(top, "sugar").makers).not.toContain("lysosome");
  });

  it("ne nomme pas une mécanique avant son palier : pas de ligue quand les coffres s'ouvrent", () => {
    const tier = opening("dailyQuests");
    expect(isVisible("leagues", tier)).toBe(false);
    for (const lang of ["fr", "en"] as const) {
      const said = resourceFacts(at(tier), "sugar")
        .ways.map((key) => translate(lang, key))
        .join(" ");
      expect(said.toLowerCase()).not.toMatch(/ligue|league/);
    }
  });
});

describe("la réserve pleine, telle que le moteur la traite (4e relecture du gardien)", () => {
  const tier = opening("dailyQuests");
  const full = (): ReturnType<typeof at> => {
    const state = at(tier);
    return { ...state, resources: { ...state.resources, sugar: capacity(state, "sugar") } };
  };

  it("la production s'arrête au plafond", () => {
    const state = full();
    const later = advance(state, state.now + 3_600_000).state;
    expect(later.resources.sugar).toBe(capacity(later, "sugar"));
  });

  it("un coffre entre en entier, au-delà du plafond : la fiche le dit", () => {
    const state = full();
    const gift = 50 * MICRO;
    const chest = { kind: "quest" as const, at: 0, level: 0, sugar: gift, bricks: 0, proteins: 0 };
    const withChest = { ...state, chests: [{ ...chest, energy: 0, boosts: 0 }] };
    const opened = applyOrder(withChest, { type: "openReward", index: 0 }, state.now);
    expect(opened.ok).toBe(true);
    if (!opened.ok) return;
    expect(opened.state.resources.sugar).toBe(capacity(state, "sugar") + gift);
    const note = resourceFacts(state, "sugar").fullNote;
    expect(translate("fr", note)).toMatch(/coffre/);
    expect(translate("en", note)).toMatch(/chest/);
  });
  it("une récompense de tuto entre aussi en entier ; la fiche nomme tout ce qu'on reçoit", () => {
    const top = at(29);
    const state = { ...top, resources: { ...top.resources, sugar: capacity(top, "sugar") } };
    const id = TUTORIAL_IDS.find((tutorial) => tutorialLoot(tutorial).sugar > 0);
    expect(id).toBeDefined();
    if (id === undefined) return;
    const claimed = applyOrder(state, { type: "claimTutorial", tutorial: id }, state.now);
    expect(claimed.ok).toBe(true);
    if (!claimed.ok) return;
    expect(claimed.state.resources.sugar).toBeGreaterThan(capacity(state, "sugar"));
    const note = resourceFacts(state, "sugar").fullNote;
    expect(translate("fr", note)).toMatch(/récompense.*coffre.*cadeau/);
    expect(translate("en", note)).toMatch(/reward.*chest.*gift/);
  });
  it("seule la fiche des protéines nomme l'achat : la ration est le seul achat qui en donne", () => {
    // core/alliance.test.ts vérifie que la ration donne des protéines, et rien d'autre.
    const top = at(29);
    for (const id of RESOURCE_IDS) {
      const note = resourceFacts(top, id).fullNote;
      const named = /achat/.test(translate("fr", note)) && /purchase/.test(translate("en", note));
      expect([id, named]).toEqual([id, id === "proteins"]);
    }
  });
});
