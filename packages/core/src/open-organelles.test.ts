import { BALANCE, ORGANELLE_IDS, RETIRED_ORGANELLES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { organelleOpen, rankNeeds } from "./index";
import { splicer } from "./splicing.fixture";

describe("les organites ouverts", () => {
  it("un organite existe à partir du palier de sa case, jamais avant ; un retiré, jamais", () => {
    for (const id of RETIRED_ORGANELLES) {
      expect(organelleOpen({ tier: 12, troopRank: 5 }, id)).toBe(false);
    }
    for (const id of ORGANELLE_IDS.filter((one) => !RETIRED_ORGANELLES.includes(one))) {
      const tier = BALANCE.organelles[id].tier;
      expect(organelleOpen({ tier, troopRank: 5 }, id)).toBe(true);
      if (tier > 0) expect(organelleOpen({ tier: tier - 1, troopRank: 5 }, id)).toBe(false);
    }
  });

  it("le Spliceosome attend la première recherche, à tout palier ; aucun autre ne l'attend", () => {
    const early = ORGANELLE_IDS.filter(
      (id) =>
        organelleOpen({ tier: 12, troopRank: 2 }, id) &&
        !organelleOpen({ tier: 12, troopRank: 1 }, id),
    );
    expect(early).toEqual(["spliceosome"]);
  });
});

describe("ce qu'un niveau de troupe demande", () => {
  it("un organite que le palier ferme encore reste demandé : la recherche ne passe pas sans lui", () => {
    const state = { ...splicer({}, { tier: 4, troopRank: 2 }) };
    const organelles = Object.fromEntries(ORGANELLE_IDS.map((id) => [id, 20]));
    const low = { ...state, organelles: { ...state.organelles, ...organelles, wall: 0 } };
    expect(BALANCE.organelles.wall.tier).toBeGreaterThan(low.tier);
    expect(rankNeeds(low, 3).map(({ organelle }) => organelle)).toEqual(["wall"]);
  });
});
