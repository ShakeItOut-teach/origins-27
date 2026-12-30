import { MICRO, applyOrder, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, EVOLUTION_IDS, ORGANELLE_IDS, RETIRED_ORGANELLES } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  BUILD_ORDER,
  boostTarget,
  buildPriority,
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

describe("les bâtiments (ADR 0104, ADR 0201)", () => {
  it("le robot bâtit et monte chaque bâtiment, aucun retiré", () => {
    const built = ORGANELLE_IDS.filter((id) => !RETIRED_ORGANELLES.includes(id));
    expect([...BUILD_ORDER].sort()).toEqual([...built].sort());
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
    expect(rankResearchReady({ ...armed, tier: 4 })).toBe(true);
    expect(rankResearchReady({ ...armed, tier: 3 })).toBe(false);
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

describe("les accélérateurs du robot (ADR 0200)", () => {
  const minutes = (count: number): number => START + count * 60_000;
  const research = (count: number): Partial<PlayerState> => ({
    research: { evolution: EVOLUTION_IDS[0], toLevel: 2, endsAt: minutes(count) },
  });
  const construction = (count: number): Partial<PlayerState> => ({
    construction: {
      organelle: "vacuole",
      toLevel: 2,
      helped: false,
      endsAt: minutes(count),
      durationMs: minutes(count) - START,
    },
  });
  const target = (...running: Partial<PlayerState>[]) =>
    boostTarget(
      Object.assign({ ...at(8, 0), boostMs: 3 * 3_600_000 }, ...running) as PlayerState,
      START,
    );

  it("une longue recherche d'abord, puis un chantier, puis une recherche courte", () => {
    expect(target(research(21), construction(60))).toBe("research");
    expect(target(research(19), construction(60))).toBe("construction");
    expect(target(research(19))).toBe("research");
    expect(target(research(9), construction(8))).toBe("research");
  });

  it("rien en dessous de huit minutes, ni sans accélérateur, ni sans rien en cours", () => {
    expect(target(research(8), construction(8))).toBeNull();
    expect(target()).toBeNull();
    expect(target(research(60), { boostMs: 0 })).toBeNull();
  });

  it("l'heure offerte finit chaque chantier, même court, avant le palier des accélérateurs", () => {
    const early = { ...at(3, 0), boostMs: 10 * 3_600_000, startBoostMs: 60_000 };
    const running = { ...early, ...construction(1) };
    expect(boostTarget(running, START)).toBe("construction");
    expect(boostTarget({ ...early, ...research(60) }, START)).toBeNull();
    expect(boostTarget({ ...running, startBoostMs: 0 }, START)).toBeNull();
  });
});
