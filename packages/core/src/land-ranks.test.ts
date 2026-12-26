/**
 * Sur la terre ferme, chaque organite gagne un rang de plus (ADR 0115, décision 6) : « tous les
 * bâtiments peuvent être améliorés oui de +1. Toujours sous les même régles d'augmentation, sauf
 * pour le stockage qui double ». Sous la mer, le plus haut rang reste le 20, et le refus dit le
 * chemin : sortir des eaux.
 */
import { BALANCE, ORGANELLE_IDS, RETIRED_ORGANELLES } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  applyOrder,
  capacity,
  createPlayer,
  deserializeState,
  levelCost,
  levelDuration,
  maxLevelOf,
  onLand,
  productionRate,
  serializeState,
} from "./index";
import type { PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 25 * DAY_MS;
const SEA_TOP = BALANCE.higherRanks.maxLevel;
const LAND_TOP = SEA_TOP + BALANCE.apex.landRanks.levels;
const LANDED = { endsAt: SEASON + 24 * DAY_MS, place: 3 };
const LEAVING = { endsAt: NOW + DAY_MS, place: 0 };

/** Tout au rang 20, de quoi tout payer : sous la mer, en train d'en sortir, ou sur la terre. */
function apex(
  where: "sea" | "leaving" | "land",
  levels: Partial<Record<OrganelleId, number>> = {},
) {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const organelles = Object.fromEntries(ORGANELLE_IDS.map((id) => [id, SEA_TOP])) as Record<
    OrganelleId,
    number
  >;
  const state: PlayerState = {
    ...base,
    tier: BALANCE.apex.tier,
    troopRank: 5,
    organelles: { ...organelles, ...levels },
    resources: { sugar: 10 ** 15, bricks: 10 ** 15, proteins: 10 ** 12 },
    apex: where === "land" ? LANDED : where === "leaving" ? LEAVING : null,
  };
  return state;
}

/** Une cellule sans aucun bonus, au rang voulu : prix, durées et réserve s'y lisent bruts. */
function bare(organelle: OrganelleId, level: number): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return { ...base, organelles: { ...base.organelles, [organelle]: level } };
}

function late(): NonNullable<typeof BALANCE.higherRanks.late> {
  const rules = BALANCE.higherRanks.late;
  if (rules === undefined) throw new Error("le second temps des rangs supérieurs manque");
  return rules;
}

describe("le plus haut rang dépend de la terre ferme (ADR 0115, décision 6)", () => {
  it("sous la mer, le rang 20 ; sur la terre ferme, un de plus, pour chaque organite", () => {
    expect(LAND_TOP).toBe(21);
    for (const id of ORGANELLE_IDS) {
      expect(maxLevelOf(apex("sea"), id), id).toBe(SEA_TOP);
      expect(maxLevelOf(apex("leaving"), id), id).toBe(SEA_TOP);
      expect(maxLevelOf(apex("land"), id), id).toBe(LAND_TOP);
    }
    expect(onLand(apex("land"))).toBe(true);
    expect(onLand(apex("leaving"))).toBe(false);
  });

  it("sous la mer, l'ordre au-delà du rang 20 est refusé : il faut sortir des eaux", () => {
    for (const where of ["sea", "leaving"] as const) {
      // Un organite retiré (ADR 0135) ne s'améliore plus du tout.
      for (const id of ORGANELLE_IDS.filter((one) => !RETIRED_ORGANELLES.includes(one))) {
        const result = applyOrder(apex(where), { type: "upgrade", organelle: id }, NOW);
        expect(result, `${where} ${id}`).toEqual({ ok: false, error: "needsLand" });
      }
    }
  });

  it("sur la terre ferme, le Noyau monte au rang 21, et la Vacuole avec lui (un rang d'avance)", () => {
    for (const id of ["nucleus", "vacuole"] as const) {
      const result = applyOrder(apex("land"), { type: "upgrade", organelle: id }, NOW);
      if (!result.ok) throw new Error(`${id} refusé : ${result.error}`);
      expect(result.state.construction).toMatchObject({ organelle: id, toLevel: LAND_TOP });
    }
  });

  it("les règles d'augmentation restent : le Noyau commande, puis plus rien au-delà du 21", () => {
    const capped = applyOrder(apex("land"), { type: "upgrade", organelle: "receptor" }, NOW);
    expect(capped).toEqual({ ok: false, error: "needsNucleus" });
    const top = apex("land", { nucleus: LAND_TOP, receptor: LAND_TOP });
    const result = applyOrder(top, { type: "upgrade", organelle: "receptor" }, NOW);
    expect(result).toEqual({ ok: false, error: "maxLevel" });
    const nucleus = applyOrder(top, { type: "upgrade", organelle: "nucleus" }, NOW);
    expect(nucleus).toEqual({ ok: false, error: "maxLevel" });
  });

  it("le même ordre, deux fois : le même chantier, sans hasard (ADR 0018)", () => {
    const order = { type: "upgrade", organelle: "nucleus" } as const;
    expect(applyOrder(apex("land"), order, NOW)).toEqual(applyOrder(apex("land"), order, NOW));
  });
});

describe("le rang 21 suit la suite des rangs", () => {
  it("son prix grandit au rythme du second temps, pour chaque organite", () => {
    for (const id of ORGANELLE_IDS) {
      const state = bare("mitochondrion", 1);
      const before = levelCost(state, id, SEA_TOP);
      const after = levelCost(state, id, LAND_TOP);
      const growth = late().costGrowthPercent;
      expect(after.sugar, id).toBe(Math.floor((before.sugar * growth) / 100));
      expect(after.bricks, id).toBe(Math.floor((before.bricks * growth) / 100));
    }
  });

  it("sa durée aussi : le Noyau 21 dure 22 % de plus que le Noyau 20", () => {
    const state = bare("mitochondrion", 1);
    const before = levelDuration(state, "nucleus", SEA_TOP);
    const after = levelDuration(state, "nucleus", LAND_TOP);
    expect(Math.abs(after - Math.floor((before * late().timeGrowthPercent) / 100))).toBeLessThan(2);
    for (const id of ORGANELLE_IDS) {
      expect(levelDuration(state, id, LAND_TOP), id).toBeGreaterThan(
        levelDuration(state, id, SEA_TOP),
      );
    }
  });

  it("son effet est celui d'un rang de plus : la Mitochondrie 21 produit pour 21 rangs", () => {
    const effect = BALANCE.organelles.mitochondrion.effect;
    if (effect.kind !== "production") throw new Error("la Mitochondrie produit");
    const rate = productionRate(bare("mitochondrion", LAND_TOP), "sugar");
    expect(rate).toBe(effect.milliPerSecondPerLevel * LAND_TOP);
  });
});

describe("au rang de la terre ferme, le stockage double", () => {
  it("la Vacuole 21 contient deux fois la Vacuole 20, pour chaque ressource", () => {
    for (const resource of ["sugar", "bricks", "proteins"] as const) {
      const sea = capacity(bare("vacuole", SEA_TOP), resource);
      const land = capacity(bare("vacuole", LAND_TOP), resource);
      expect(land, resource).toBe((sea * BALANCE.apex.landRanks.storageGrowthPercent) / 100);
      expect(land, resource).toBe(2 * sea);
    }
  });

  it("la réserve d'avant ne bouge pas : la Vacuole 20 grandit toujours au rythme des prix", () => {
    const at19 = capacity(bare("vacuole", SEA_TOP - 1), "sugar") / MICRO;
    const at20 = capacity(bare("vacuole", SEA_TOP), "sugar") / MICRO;
    expect(at20).toBe(Math.floor((at19 * late().costGrowthPercent) / 100));
  });

  it("la Vacuole 21 contient le prix du rang 21 de tous les organites", () => {
    const store = bare("vacuole", LAND_TOP);
    for (const id of ORGANELLE_IDS) {
      const cost = levelCost(store, id, LAND_TOP);
      expect(cost.sugar, id).toBeLessThanOrEqual(capacity(store, "sugar"));
      expect(cost.bricks, id).toBeLessThanOrEqual(capacity(store, "bricks"));
    }
  });
});

describe("la sauvegarde garde sa forme (règle B-20)", () => {
  it("un organite au rang 21 se sauvegarde et se relit tel quel", () => {
    const state = apex("land", { nucleus: LAND_TOP, vacuole: LAND_TOP });
    expect(deserializeState(serializeState(state))).toEqual(state);
  });
});
