import { BALANCE, GENE_FAMILIES, GENE_ROWS, MUTATION_IDS } from "@o27/data";
import type { MutationId, Order } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  apexLineage,
  applyOrder,
  canChooseGenes,
  createPlayer,
  geneDiscarded,
  geneRowOffer,
  geneTraits,
  hasLineage,
  openRow,
  rowDone,
  rowGenes,
  rowPrice,
  rowTier,
} from "./index";
import type { OrderErrorCode, PlayerState } from "./index";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const GRID = BALANCE.geneGrid;
const RESOURCE = GRID.price.resource;

interface Setup {
  readonly tier: number;
  readonly mutations?: readonly MutationId[];
  readonly plasmid?: number;
  readonly wealth?: number;
}

/** Un joueur du palier demandé, avec ses gènes, et assez de la ressource du prix. */
function player({ tier, mutations = [], plasmid = 1, wealth = 10_000_000 }: Setup): PlayerState {
  // Les paliers à date : le joueur vit le jour où son palier s'ouvre.
  const day = tier >= 11 ? 17 : tier >= 8 ? 6 : 4;
  const now = SEASON + (day - 1) * DAY_MS + HOUR;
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
        rivalFights: 3,
        leagueEntered: tier >= 8 ? 1 : 0,
      },
      organelles: { ...base.organelles, vacuole: 20, plasmid },
      resources: { ...base.resources, [RESOURCE]: wealth * MICRO },
      shieldUntil: now + 20 * DAY_MS,
      nextRaidAt: now + 25 * DAY_MS,
    },
    now,
  ).state;
}

function choose(genes: readonly MutationId[]): Order {
  return { type: "chooseGenes", genes: [...genes] };
}

function result(state: PlayerState, order: Order): PlayerState | OrderErrorCode {
  const outcome = applyOrder(state, order, state.now);
  return outcome.ok ? outcome.state : outcome.error;
}

function ok(state: PlayerState, order: Order): PlayerState {
  const outcome = applyOrder(state, order, state.now);
  if (!outcome.ok) throw new Error(`ordre refusé : ${outcome.error}`);
  return outcome.state;
}

const ROW_1: MutationId[] = ["fastMetabolism", "digestivePouch", "swiftCilia", "thickWall"];
const ROW_2: MutationId[] = ["thrift", "harpoon", "quickDivision", "armorPlates"];
const ROW_3: MutationId[] = ["voracity", "swarming", "flagellum", "dormancy"];

describe("la grille des gènes (ADR 0111)", () => {
  it("trois lignes de quatre gènes, une colonne par famille, aux paliers 2, 8 et 11", () => {
    expect([1, 2, 3].map(rowGenes)).toEqual([ROW_1, ROW_2, ROW_3]);
    for (let row = 1; row <= GENE_ROWS; row += 1) {
      expect(rowGenes(row).map((id) => BALANCE.mutations[id].family)).toEqual([...GENE_FAMILIES]);
    }
    expect([1, 2, 3].map(rowTier)).toEqual([2, 8, 11]);
    expect(rowTier(4)).toBe(Number.POSITIVE_INFINITY);
  });

  it("le prix d'une ligne est le carré du prix de la ligne d'avant", () => {
    const state = player({ tier: 11, plasmid: 1 });
    const price = (row: number): number => rowPrice(state, row)[RESOURCE];
    expect(price(1)).toBe(GRID.price.base * MICRO);
    expect(price(2)).toBe(GRID.price.base ** 2 * MICRO);
    expect(price(3)).toBe(GRID.price.base ** 4 * MICRO);
    // Le prix ne demande qu'une ressource.
    const others = Object.entries(rowPrice(state, 3)).filter(([id]) => id !== RESOURCE);
    expect(others.every(([, amount]) => amount === 0)).toBe(true);
  });

  it("chaque niveau du Plasmide au-delà du premier fait baisser le prix, jusqu'au plancher", () => {
    const one = rowPrice(player({ tier: 8, plasmid: 1 }), 2)[RESOURCE];
    const five = rowPrice(player({ tier: 8, plasmid: 5 }), 2)[RESOURCE];
    const effect = BALANCE.organelles.plasmid.effect;
    if (effect.kind !== "genome") throw new Error("Plasmide : effet attendu « genome »");
    expect(five).toBe(Math.floor((one * (100 + 4 * effect.mutationCostPercentPerLevel)) / 100));
    const floor = Math.floor((one * (100 + BALANCE.modifierFloorPercent)) / 100);
    expect(rowPrice(player({ tier: 8, plasmid: 500 }), 2)[RESOURCE]).toBe(floor);
  });
});

describe("choisir deux gènes d'une ligne", () => {
  it("au palier 2, la première ligne est ouverte, sans organite, deux gènes à prendre", () => {
    const state = player({ tier: 2, plasmid: 0 });
    expect(openRow(state)).toBe(1);
    expect(geneRowOffer(state)).toMatchObject({ row: 1, genes: ROW_1, take: 2, blocked: null });
    expect(canChooseGenes(state)).toBe(true);
  });

  it("les deux gènes sont pris dans l'ordre du joueur, la ligne payée, les deux autres écartés", () => {
    const state = player({ tier: 2, plasmid: 0 });
    const after = ok(state, choose(["thickWall", "fastMetabolism"]));
    expect(after.mutations).toEqual(["thickWall", "fastMetabolism"]);
    expect(after.resources[RESOURCE]).toBe(state.resources[RESOURCE] - GRID.price.base * MICRO);
    expect(after.counters.mutationsChosen).toBe(state.counters.mutationsChosen + 2);
    expect(rowDone(after, 1)).toBe(true);
    expect(geneDiscarded(after, "swiftCilia")).toBe(true);
    expect(geneDiscarded(after, "digestivePouch")).toBe(true);
    expect(geneDiscarded(after, "thickWall")).toBe(false);
    expect(geneDiscarded(after, "thrift")).toBe(false);
    const outcome = applyOrder(state, choose(["thickWall", "fastMetabolism"]), state.now);
    if (!outcome.ok) throw new Error(outcome.error);
    expect(outcome.events).toContainEqual({
      type: "genesChosen",
      at: state.now,
      row: 1,
      genes: ["thickWall", "fastMetabolism"],
      price: GRID.price.base * MICRO,
    });
  });

  it("refuse un gène hors de la ligne, un seul gène, deux fois le même, ou trop peu de ressource", () => {
    const state = player({ tier: 2, plasmid: 0 });
    expect(result(state, choose(["thickWall", "thrift"]))).toBe("notInOffer");
    expect(result(state, choose(["thickWall"]))).toBe("notInOffer");
    expect(result(state, choose(["thickWall", "thickWall"]))).toBe("notInOffer");
    expect(result(state, choose(["thickWall", "swiftCilia", "fastMetabolism"]))).toBe("notInOffer");
    const poor = player({ tier: 2, plasmid: 0, wealth: GRID.price.base - 1 });
    expect(result(poor, choose(["thickWall", "swiftCilia"]))).toBe("insufficient");
  });

  it("une ligne validée l'est pour toujours : la suivante attend son palier", () => {
    const done = ok(player({ tier: 7 }), choose(["thickWall", "fastMetabolism"]));
    expect(openRow(done)).toBe(2);
    expect(geneRowOffer(done)?.blocked).toBe("locked");
    expect(canChooseGenes(done)).toBe(false);
    expect(result(done, choose(["swiftCilia", "digestivePouch"]))).toBe("locked");
    expect(result(done, choose(["thrift", "harpoon"]))).toBe("locked");
  });

  it("dès la deuxième ligne, il faut le Plasmide : le refus le nomme", () => {
    const bare = player({ tier: 8, mutations: ["thickWall", "fastMetabolism"], plasmid: 0 });
    expect(geneRowOffer(bare)?.blocked).toBe("needsOrganelle");
    expect(canChooseGenes(bare)).toBe(true);
    const outcome = applyOrder(bare, choose(["thrift", "armorPlates"]), bare.now);
    expect(outcome).toEqual({
      ok: false,
      error: "needsOrganelle",
      missing: [{ organelle: "plasmid", level: 1 }],
    });
  });

  it("à la deuxième ligne, on peut changer de colonne, et la troisième annonce l'APEX", () => {
    const one = player({ tier: 11, mutations: ["fastMetabolism", "thickWall"] });
    const two = ok(one, choose(["quickDivision", "armorPlates"]));
    expect(two.resources[RESOURCE]).toBe(one.resources[RESOURCE] - GRID.price.base ** 2 * MICRO);
    const three = ok(two, choose(["dormancy", "swarming"]));
    expect(geneTraits(three)).toEqual([
      ["fastMetabolism", "quickDivision", "dormancy"],
      ["thickWall", "armorPlates", "swarming"],
    ]);
    expect(openRow(three)).toBeNull();
    expect(geneRowOffer(three)).toBeNull();
    expect(result(three, choose(["voracity", "flagellum"]))).toBe("noMoreMutations");
    // Trois gènes de Résilience : la lignée, et l'APEX qu'elle désigne.
    expect(hasLineage(three, "resilience")).toBe(true);
    expect(apexLineage(three)).toBe("ankylosaur");
  });

  it("les deux traits suivent l'ordre du joueur, ligne après ligne", () => {
    expect(geneTraits(player({ tier: 2 }))).toEqual([[], []]);
    const state = player({ tier: 8, mutations: ["swiftCilia", "thickWall", "harpoon"] });
    expect(geneTraits(state)).toEqual([["swiftCilia", "harpoon"], ["thickWall"]]);
  });
});

describe("les anciens ordres du tirage", () => {
  it("sont refusés par un code que l'ancien site connaît", () => {
    const state = player({ tier: 4 });
    expect(result(state, { type: "chooseMutation", mutation: "thrift" })).toBe("noOffer");
    expect(result(state, { type: "buyMutation" })).toBe("noMoreMutations");
  });

  it("une mutation tirée avant la grille et jamais choisie s'efface au premier choix", () => {
    const state = { ...player({ tier: 2, plasmid: 0 }), mutationOffer: ["thrift"] as const };
    expect(ok(state, choose(["thickWall", "swiftCilia"])).mutationOffer).toBeNull();
  });
});

describe("une ancienne partie, aux gènes tirés au sort", () => {
  it("garde tous ses gènes ; une ligne qui en a deux est validée ; on complète la première", () => {
    const old = player({
      tier: 8,
      mutations: ["thrift", "swiftCilia", "voracity", "quickDivision", "armorPlates"],
    });
    expect(rowDone(old, 2)).toBe(true);
    expect(geneDiscarded(old, "harpoon")).toBe(true);
    expect(openRow(old)).toBe(1);
    expect(geneRowOffer(old)?.take).toBe(1);
    expect(result(old, choose(["thickWall", "fastMetabolism"]))).toBe("notInOffer");
    const done = ok(old, choose(["thickWall"]));
    expect(done.mutations).toHaveLength(6);
    // Les lignes 1 et 2 sont pleines : la troisième attend son palier.
    expect(openRow(done)).toBe(3);
  });
});

describe("propriétés", () => {
  it("quel que soit le choix, deux gènes par ligne au plus, jamais de ressource négative", () => {
    const pick = fc.subarray([...MUTATION_IDS], { minLength: 1, maxLength: 3 });
    fc.assert(
      fc.property(
        fc.array(pick, { maxLength: 5 }),
        fc.integer({ min: 0, max: 200_000 }),
        (orders, wealth) => {
          let state = player({ tier: 11, wealth });
          for (const genes of orders) {
            const outcome = applyOrder(state, choose(genes), state.now);
            if (outcome.ok) state = outcome.state;
          }
          for (let row = 1; row <= GENE_ROWS; row += 1) {
            const owned = state.mutations.filter((id) => BALANCE.mutations[id].row === row);
            expect(owned.length).toBeLessThanOrEqual(GRID.perRow);
          }
          expect(state.resources[RESOURCE]).toBeGreaterThanOrEqual(0);
        },
      ),
    );
  });
});
