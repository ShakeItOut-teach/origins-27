import { MICRO, applyOrder, createPlayer, oceanPredators, partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS, RETIRED_ORGANELLES } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  BUILD_ORDER,
  buildPriority,
  canTame,
  nucleusLack,
  racing,
  rankResearchReady,
} from "./habits";

const START = 1_800_000_000_000;

function at(tier: number, zone: number): PlayerState {
  const state = createPlayer(7, START, START, { worldSeed: 27, slot: 4 });
  return { ...state, tier, zone };
}

describe("la course à la sortie des eaux", () => {
  it("n'attend pas le palier de l'APEX moins deux", () => {
    expect(racing(at(BALANCE.apex.tier - 3, 3))).toBe(false);
  });

  it("loin de la surface, on bâtit d'abord de quoi produire, même au palier de l'APEX", () => {
    expect(racing(at(BALANCE.apex.tier, 0))).toBe(false);
    expect(racing(at(BALANCE.apex.tier, 1))).toBe(false);
  });

  it("commence dans la zone crépusculaire, et s'arrête une fois sorti des eaux", () => {
    expect(racing(at(BALANCE.apex.tier - 2, 2))).toBe(true);
    const out = at(BALANCE.apex.tier, 3);
    expect(racing(out)).toBe(true);
    expect(racing({ ...out, apex: { endsAt: START, place: 1 } })).toBe(false);
  });

  it("pendant la course, le Noyau ne passe pas devant : tout au rang 20, le moins avancé d'abord", () => {
    const out = at(BALANCE.apex.tier, 3);
    const organelles = { ...out.organelles };
    for (const id of ORGANELLE_IDS) organelles[id] = 16;
    const state = { ...out, organelles: { ...organelles, nucleus: 14, receptor: 12 } };
    const { first, open } = buildPriority(state, []);
    expect(first).not.toContain("nucleus");
    expect(open.slice(0, 2)).toEqual(["receptor", "nucleus"]);
  });
});

describe("les quatorze bâtiments (ADR 0104)", () => {
  it("le robot bâtit et monte chaque bâtiment, les quatre nouveaux compris, aucun retiré", () => {
    const built = ORGANELLE_IDS.filter((id) => !RETIRED_ORGANELLES.includes(id));
    expect([...BUILD_ORDER].sort()).toEqual([...built].sort());
  });

  it("il n'apprivoise qu'une fois le Symbiosome bâti, et sans compagnon", () => {
    const ready = at(BALANCE.companion.tier, 0);
    expect(canTame(ready)).toBe(false);
    const home = { ...ready, organelles: { ...ready.organelles, symbiosome: 1 } };
    expect(canTame(home)).toBe(true);
    expect(canTame({ ...home, tier: BALANCE.companion.tier - 1 })).toBe(false);
    const pet = { species: 0, genes: { metabolism: 0, predation: 0, mobility: 0, resilience: 0 } };
    expect(canTame({ ...home, companion: pet })).toBe(false);
  });

  it("un groupe déjà parti apprivoiser : il chasse le prédateur suivant au lieu de l'apprivoiser", () => {
    const ready = at(BALANCE.companion.tier, 0);
    const home: PlayerState = {
      ...ready,
      organelles: { ...ready.organelles, symbiosome: 1 },
      troops: partyOf({ hunter: 10 }),
      energy: BALANCE.energy.max,
    };
    const predator = oceanPredators(home.worldSeed, START).find((entry) => entry.zone === 0);
    if (predator === undefined) throw new Error("prédateur attendu");
    const party = partyOf({ hunter: 5 });
    const sent = applyOrder(home, { type: "tamePredator", predator: predator.id, party }, START);
    if (!sent.ok) throw new Error(sent.error);
    expect(canTame(sent.state)).toBe(false);
    const recalled = applyOrder(sent.state, { type: "cancelHunt" }, START + 1000);
    if (!recalled.ok) throw new Error(recalled.error);
    expect(canTame(recalled.state)).toBe(true);
  });
});

describe("la rotation du Noyau (lot 3)", () => {
  it("le robot bâtit d'abord ce que le refus du Noyau nomme, le moins avancé d'abord", () => {
    const base = at(9, 0);
    const state: PlayerState = {
      ...base,
      counters: { ...base.counters, harvests: 10, organellesBuilt: 4, mutationsChosen: 1 },
      organelles: { ...base.organelles, nucleus: 8, mitochondrion: 7, ribosome: 5, nursery: 8 },
    };
    const refused = applyOrder(state, { type: "upgrade", organelle: "nucleus" }, state.now);
    const lacking = nucleusLack(refused);
    expect(lacking.map((need) => need.organelle)).toContain("mitochondrion");
    const { first, open } = buildPriority(state, lacking);
    // Le moins avancé d'abord ; ce qui est déjà au niveau demandé n'y est pas.
    expect(first[0]).not.toBe("nursery");
    expect(first).not.toContain("nursery");
    expect(first.indexOf("ribosome")).toBeLessThan(first.indexOf("mitochondrion"));
    expect(open.slice(0, first.length)).toEqual(first);
    // Un autre refus du Noyau ne nomme rien : ici, de quoi payer manque.
    const young = at(2, 0);
    const lined = {
      ...young,
      organelles: { ...young.organelles, mitochondrion: 1, vacuole: 1, cilia: 1 },
    };
    const ready = applyOrder(lined, { type: "upgrade", organelle: "nucleus" }, START);
    expect(ready).toMatchObject({ ok: false, error: "insufficient" });
    expect(nucleusLack(ready)).toEqual([]);
    expect(buildPriority(state, []).first).toEqual([]);
  });
});

describe("la recherche des rangs (lot 3)", () => {
  it("le robot la lance dès que ses organites sont au niveau et qu'il peut la payer", () => {
    const base = at(8, 0);
    const armed: PlayerState = {
      ...base,
      organelles: { ...base.organelles, nursery: 4, reticulum: 4, symbiosome: 4, ribosome: 4 },
      resources: { sugar: 1000 * MICRO, bricks: 1000 * MICRO, proteins: 100 * MICRO },
    };
    expect(rankResearchReady(armed)).toBe(true);
    // Avant le palier 8, sans Réticulum, un organite en retard, trop pauvre ou déjà en recherche.
    expect(rankResearchReady({ ...armed, tier: 7 })).toBe(false);
    expect(rankResearchReady({ ...armed, organelles: { ...armed.organelles, reticulum: 0 } })).toBe(
      false,
    );
    expect(
      rankResearchReady({ ...armed, organelles: { ...armed.organelles, symbiosome: 3 } }),
    ).toBe(false);
    expect(rankResearchReady({ ...armed, resources: { ...armed.resources, proteins: 0 } })).toBe(
      false,
    );
    expect(rankResearchReady({ ...armed, rankResearch: { rank: 2, endsAt: START } })).toBe(false);
    expect(rankResearchReady({ ...armed, troopRank: 5 })).toBe(false);
  });
});
