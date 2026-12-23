import { BALANCE, ORGANELLE_IDS, RETIRED_ORGANELLES } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  elementTier,
  isOrderOpen,
  isOrganelleOpen,
  isResourceShown,
  isTierOpen,
  isVisible,
  visibleElements,
} from "./unlock";

describe("les ordres permis à chaque palier", () => {
  it("un ordre est permis à partir de son palier, pas avant", () => {
    expect(isOrderOpen("harvest", 0)).toBe(true);
    expect(isOrderOpen("useBoost", 6)).toBe(false);
    expect(isOrderOpen("useBoost", 7)).toBe(true);
    expect(isOrderOpen("useBoost", 12)).toBe(true);
  });
});

describe("ce que l'écran montre à chaque palier", () => {
  it("palier 0 : la cellule, le sucre et les héros des coffres d'arrivée (ADR 0139)", () => {
    expect(visibleElements(0).sort()).toEqual(["cell", "heroes", "sugarCounter"]);
  });

  it("palier 1 : s'ajoutent les emplacements, la production, le chantier et sa file", () => {
    expect(visibleElements(1).sort()).toEqual(
      [
        "buildQueue",
        "buildSlots",
        "cell",
        "constructionTimer",
        "heroes",
        "productionRate",
        "sugarCounter",
      ].sort(),
    );
  });

  it("palier 2 : s'ajoutent les briques, l'amélioration et la mutation", () => {
    expect(visibleElements(2).sort()).toEqual(
      [
        "bricksCounter",
        "buildQueue",
        "buildSlots",
        "cell",
        "constructionTimer",
        "creatureTraits",
        "heroes",
        "mutationChoice",
        "productionRate",
        "sugarCounter",
        "upgradeButton",
      ].sort(),
    );
  });

  it("rien des paliers suivants n'est visible au palier 2", () => {
    for (const element of ["map", "troops", "rivals", "ranking", "alliances"] as const) {
      expect(isVisible(element, 2)).toBe(false);
    }
  });

  it("palier 9 : s'ajoutent les événements de zone, les alliances et la Gazette", () => {
    for (const element of ["zoneEvents", "alliances", "gazette"] as const) {
      expect(isVisible(element, 8)).toBe(false);
      expect(isVisible(element, 9)).toBe(true);
    }
    // La suite n'est pas encore livrée.
    for (const element of ["speciesSheet", "higherRanks", "crisis", "apexRace"] as const) {
      expect(isVisible(element, 9)).toBe(false);
    }
  });

  it("palier 10 : s'ajoutent les rangs supérieurs ; la crise et l'APEX attendent", () => {
    expect(isVisible("higherRanks", 10)).toBe(true);
    for (const element of ["speciesSheet", "crisis", "apexRace"] as const) {
      expect(isVisible(element, 10)).toBe(false);
    }
  });

  it("palier 11 : la crise et la fiche d'espèce ; la récolte automatique dès le palier 4", () => {
    expect(isVisible("crisis", 11)).toBe(true);
    expect(isVisible("speciesSheet", 11)).toBe(true);
    expect(isVisible("apexRace", 11)).toBe(false);
    expect(isVisible("apexRace", 12)).toBe(true);
    expect(isVisible("museum", 12)).toBe(true);
    expect(isVisible("autoHarvest", 3)).toBe(false);
    expect(isVisible("autoHarvest", 4)).toBe(true);
    expect(isVisible("militaryResearch", 8)).toBe(true);
  });
});

describe("un palier ouvert", () => {
  it("ce qui s'ouvre à un palier l'est à ce palier et après, pas avant", () => {
    expect(isTierOpen(2, 1)).toBe(false);
    expect(isTierOpen(2, 2)).toBe(true);
    expect(isTierOpen(2, 5)).toBe(true);
  });
});

describe("les ressources montrées", () => {
  it("une ressource se montre à partir du palier où son compteur s'ouvre", () => {
    expect(isResourceShown("sugar", 0)).toBe(true);
    expect(isResourceShown("bricks", 1)).toBe(false);
    expect(isResourceShown("bricks", 2)).toBe(true);
    expect(isResourceShown("proteins", 3)).toBe(false);
    expect(isResourceShown("proteins", 4)).toBe(true);
  });
});

describe("les organites ouverts", () => {
  it("un organite existe à partir du palier de sa case, jamais avant ; un retiré, jamais", () => {
    for (const id of RETIRED_ORGANELLES) expect(isOrganelleOpen(id, 12)).toBe(false);
    for (const id of ORGANELLE_IDS.filter((one) => !RETIRED_ORGANELLES.includes(one))) {
      const tier = BALANCE.organelles[id].tier;
      expect(isOrganelleOpen(id, tier)).toBe(true);
      if (tier > 0) expect(isOrganelleOpen(id, tier - 1)).toBe(false);
    }
  });
});

describe("le palier d'un élément, lu dans la table", () => {
  it("rend le palier où l'élément s'ouvre, celui que suit isVisible", () => {
    const tier = elementTier("buildSlots");
    expect(isVisible("buildSlots", tier)).toBe(true);
    if (tier > 0) expect(isVisible("buildSlots", tier - 1)).toBe(false);
  });

  it("un élément hors de la table est une erreur, pas un palier inventé", () => {
    expect(() => elementTier("absent" as Parameters<typeof elementTier>[0])).toThrow(RangeError);
  });
});
