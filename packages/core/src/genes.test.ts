import { BALANCE, GENE_FAMILIES, MUTATION_IDS } from "@o27/data";
import type { MutationId, Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import { drillMaxLevel } from "./drills";
import {
  SAVE_VERSION,
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  defensePower,
  deserializeState,
  familyGenes,
  foePower,
  hasLineage,
  modifierPercent,
  partyOf,
  partyPower,
  productionRate,
  serializeState,
  totalPower,
  trainMs,
  troopShown,
  upkeepRate,
} from "./index";
import type { OrderErrorCode, PlayerState } from "./index";
import { withSingleSorties } from "./save-former.fixture";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 6 * DAY_MS + HOUR;
const GENES = BALANCE.genes;

/** Un joueur riche du palier demandé, avec les mutations demandées, que personne ne dérange. */
function player(tier: number, mutations: readonly MutationId[] = []): PlayerState {
  // Le palier 8 s'ouvre à date fixe : un joueur du palier 7 vit donc au quatrième jour.
  const now = tier >= 8 ? NOW : SEASON + 3 * DAY_MS + HOUR;
  const base = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
  return advance(
    {
      ...base,
      tier,
      mutations,
      counters: {
        ...base.counters,
        harvests: 10,
        organellesBuilt: 4,
        mutationsChosen: Math.max(1, mutations.length),
        mapHarvests: 5,
        huntsWon: 1,
        rivalFights: tier >= 7 ? 3 : 1,
        leagueEntered: tier >= 8 ? 1 : 0,
      },
      // Le Plasmide vend les mutations (ADR 0104).
      organelles: {
        ...base.organelles,
        mitochondrion: 3,
        vacuole: 5,
        nursery: 1,
        wall: 2,
        plasmid: 1,
      },
      resources: { sugar: 600 * MICRO, bricks: 600 * MICRO, proteins: 300 * MICRO },
      // Au palier 8, le rang 2 des cellules filles, recherché au Réticulum (lot 3).
      troopRank: tier >= 8 ? 2 : 1,
      shieldUntil: now + 20 * DAY_MS,
      nextRaidAt: now + 25 * DAY_MS,
    },
    now,
  ).state;
}

function refusal(state: PlayerState, order: Order, now: number): OrderErrorCode | null {
  const result = applyOrder(state, order, now);
  return result.ok ? null : result.error;
}

function ok(state: PlayerState, order: Order, now: number): PlayerState {
  const result = applyOrder(state, order, now);
  if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
  return result.state;
}

describe("les familles de gènes", () => {
  it("chaque famille compte trois gènes, un par ligne de la grille", () => {
    for (const family of GENE_FAMILIES) {
      const genes = MUTATION_IDS.filter((id) => BALANCE.mutations[id].family === family);
      expect(genes).toHaveLength(GENES.lineageGenes);
      expect(genes.map((id) => BALANCE.mutations[id].row).sort()).toEqual([1, 2, 3]);
    }
  });

  it("on compte les gènes par famille ; trois ouvrent la lignée, au palier 8 seulement", () => {
    const state = player(8, ["fastMetabolism", "digestivePouch", "thrift"]);
    expect(familyGenes(state, "metabolism")).toBe(2);
    expect(familyGenes(state, "predation")).toBe(1);
    expect(hasLineage(state, "metabolism")).toBe(false);
    const full = player(8, ["fastMetabolism", "voracity", "thrift"]);
    expect(hasLineage(full, "metabolism")).toBe(true);
    expect(hasLineage({ ...full, tier: 7 }, "metabolism")).toBe(false);
  });
});

describe("les lignées", () => {
  it("Métabolisme : la cellule produit plus de sucre, donc nourrit plus de troupes", () => {
    const two = player(8, ["fastMetabolism", "thrift"]);
    const three = player(8, ["fastMetabolism", "thrift", "voracity"]);
    expect(productionRate(three, "sugar")).toBeGreaterThan(productionRate(two, "sugar"));
    expect(productionRate({ ...three, tier: 7 }, "sugar")).toBe(productionRate(two, "sugar"));
  });

  it("Prédation : les adversaires pèsent moins lourd", () => {
    const lineage = player(8, ["digestivePouch", "harpoon", "swarming"]);
    expect(foePower(player(8), 120)).toBe(120);
    expect(foePower(lineage, 120)).toBe(100);
    expect(foePower(lineage, 1)).toBe(1);
  });

  it("Mobilité : moins de cellules filles perdues, le gène puis la lignée", () => {
    const three = player(8, ["flagellum", "swiftCilia", "quickDivision"]);
    expect(modifierPercent(player(8), "losses")).toBe(0);
    expect(modifierPercent(player(8, ["flagellum"]), "losses")).toBe(-15);
    expect(modifierPercent(three, "losses")).toBe(-23);
    expect(modifierPercent({ ...three, tier: 7 }, "losses")).toBe(-15);
  });

  it("au Noyau 20, le Flagelle retire 15 % des pertes restantes, la lignée 10 % de la suite", () => {
    const at = (mutations: readonly MutationId[]): number => {
      const state = player(8, mutations);
      const organelles = { ...state.organelles, nucleus: 20 };
      return modifierPercent({ ...state, organelles }, "losses");
    };
    expect(at([])).toBe(-38);
    expect(at(["flagellum"])).toBe(-47);
    expect(at(["flagellum", "swiftCilia", "quickDivision"])).toBe(-53);
  });

  it("chaque niveau de Survie épargne encore des cellules, avec le Flagelle et la lignée", () => {
    const base = player(8, ["flagellum", "swiftCilia", "quickDivision"]);
    const organelles = { ...base.organelles, nucleus: 20 };
    const totals = Array.from({ length: drillMaxLevel() + 1 }, (_, survival) =>
      modifierPercent({ ...base, organelles, drills: { ...base.drills, survival } }, "losses"),
    );
    expect(totals).toEqual([-53, -55, -57, -60, -62, -64, -67, -69, -72]);
  });

  it("Résilience : la cellule se défend mieux, le gène puis la lignée", () => {
    const troops = partyOf({ hunter: 10 });
    const plain = defensePower({ ...player(8), troops });
    const gene = defensePower({ ...player(8, ["armorPlates"]), troops });
    const lineage = defensePower({
      ...player(8, ["armorPlates", "dormancy", "thickWall"]),
      troops,
    });
    expect(plain).toBe(1 + 10 + 2 * 4);
    expect(gene).toBe(Math.floor((plain * 125) / 100));
    expect(lineage).toBeGreaterThan(gene);
  });

  it("les autres gènes : moins d'entretien, des naissances plus rapides", () => {
    const troops = partyOf({ hunter: 20 });
    expect(upkeepRate({ ...player(8, ["dormancy"]), troops })).toBeLessThan(
      upkeepRate({ ...player(8), troops }),
    );
    expect(trainMs(player(8, ["swarming"]), "hunter")).toBe(
      Math.floor((trainMs(player(8), "hunter") * (100 + BALANCE.mutations.swarming.percent)) / 100),
    );
  });
});

describe("les cellules filles de rang 2", () => {
  const two: MutationId[] = ["voracity", "harpoon"];
  const unscouted = (mutations: readonly MutationId[]): PlayerState => {
    const state = player(4, mutations);
    return {
      ...state,
      tier: 1,
      organelles: createPlayer(7, SEASON, NOW).organelles,
      counters: { ...state.counters, mutationsChosen: 0, mapHarvests: 0, huntsWon: 0 },
    };
  };

  it("il faut le palier des rangs et le rang 2 recherché, aucun gène (ADR 0112, ADR 0200)", () => {
    expect(troopShown(player(8), "hunter")).toBe(true);
    // Sans la recherche du rang 2 au Réticulum (lot 3), rien ne s'ouvre.
    expect(troopShown({ ...player(8, two), troopRank: 1 }, "toxic")).toBe(false);
    // Sans aucun gène, toutes les cellules filles de rang 2 s'ouvrent.
    for (const troop of ["toxic", "guardian", "scout", "carrier"] as const) {
      expect(troopShown(player(8), troop)).toBe(true);
    }
    expect(troopShown(unscouted(two), "toxic")).toBe(false);
    const order: Order = { type: "trainTroop", troop: "toxic", count: 1 };
    expect(refusal(player(8), order, NOW)).toBeNull();
    const early = unscouted(two);
    expect(refusal(early, order, early.now)).toBe("locked");
  });

  it("un rang déjà recherché avant le palier : fermée, sans parler de gène (ADR 0112)", () => {
    const early = { ...unscouted([]), troopRank: 3 };
    const order: Order = { type: "trainTroop", troop: "toxic", count: 1 };
    expect(troopShown(early, "toxic")).toBe(false);
    expect(refusal(early, order, early.now)).toBe("locked");
  });

  it("elles coûtent des protéines, naissent plus lentement, mangent double", () => {
    const state = player(8, two);
    const data = BALANCE.troops.toxic;
    const ordered = ok(state, { type: "trainTroop", troop: "toxic", count: 2 }, NOW);
    expect(ordered.resources.proteins).toBe(state.resources.proteins - 2 * data.proteins * MICRO);
    expect(ordered.resources.sugar).toBe(state.resources.sugar - 2 * data.cost.sugar * MICRO);
    const poor = { ...state, resources: { ...state.resources, proteins: 0 } };
    expect(refusal(poor, { type: "trainTroop", troop: "toxic", count: 1 }, NOW)).toBe(
      "insufficient",
    );
    const born = advance(ordered, NOW + 2 * trainMs(state, "toxic")).state;
    expect(born.troops.toxic).toBe(2);
    expect(trainMs(state, "toxic")).toBeGreaterThan(trainMs(state, "hunter"));
    expect(upkeepRate({ ...state, troops: partyOf({ toxic: 5 }) })).toBe(
      upkeepRate({ ...state, troops: partyOf({ hunter: 10 }) }),
    );
  });

  it("chacune a son rôle : frapper, défendre, porter", () => {
    expect(partyPower(partyOf({ toxic: 10 }), "aggressive")).toBe(40);
    expect(partyPower(partyOf({ toxic: 10 }), "soft")).toBe(80);
    expect(partyPower(partyOf({ carrier: 10 }), "soft")).toBe(10);
    const state = { ...player(8), organelles: { ...player(8).organelles, wall: 0 } };
    expect(defensePower({ ...state, troops: partyOf({ guardian: 10 }) })).toBe(51);
    expect(defensePower({ ...state, troops: partyOf({ toxic: 10 }) })).toBe(11);
    // À entretien égal, une armée de rang 2 frappe plus fort qu'une armée de rang 1.
    expect(partyPower(partyOf({ toxic: 10 }), "fleeing")).toBeGreaterThan(
      partyPower(partyOf({ hunter: 20 }), "fleeing"),
    );
    expect(totalPower({ ...state, troops: partyOf({ guardian: 10 }) })).toBeGreaterThan(
      totalPower({ ...state, troops: partyOf({ hunter: 10 }) }),
    );
  });

  it("une sauvegarde d'avant le palier 8 n'a simplement aucune cellule de rang 2", () => {
    const state = { ...player(7), troops: partyOf({ hunter: 4 }) };
    const old = JSON.parse(serializeState(state)) as { version: number; troops: object };
    old.version = 7;
    old.troops = { hunter: 4, armored: 0, swift: 0 };
    const back = deserializeState(JSON.stringify(withSingleSorties(old)));
    expect(back.version).toBe(SAVE_VERSION);
    expect(back.troops).toEqual(partyOf({ hunter: 4 }));
    const full = { ...player(8, two), troops: partyOf({ toxic: 3, hunter: 2 }) };
    expect(deserializeState(serializeState(full))).toEqual(full);
  });
});
