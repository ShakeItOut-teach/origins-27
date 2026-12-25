import { BALANCE, MUTATION_IDS, ORGANELLE_IDS, RETIRED_ORGANELLES } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  allianceHelpPercent,
  capacity,
  createPlayer,
  defensePower,
  donationsPerDay,
  heroArmyPercent,
  maxLevelOf,
  modifierPercent,
  mutationCostPercent,
  nucleusPercent,
  openRow,
  organelleGains,
  partyOf,
  productionRate,
  researchSpeedPercent,
  soldLevel,
  spyCapacity,
  spyPower,
  trainMs,
  travelMs,
  upgradeBlock,
} from "./index";
import type { OrganelleGain, PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 11 * DAY_MS;

function player(
  organelles: Partial<Record<OrganelleId, number>> = {},
  patch: Partial<PlayerState> = {},
): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 9,
    organelles: { ...base.organelles, mitochondrion: 5, vacuole: 6, nucleus: 6, ...organelles },
    troops: partyOf({ hunter: 20 }),
    ...patch,
  };
}

const nameOf = (gain: OrganelleGain): string =>
  gain.id === "production" || gain.id === "storage" ? `${gain.id}:${gain.resource}` : gain.id;

function steps(state: PlayerState, id: OrganelleId): Record<string, [number, number | null]> {
  return Object.fromEntries(
    organelleGains(state, id).map((gain) => [nameOf(gain), [gain.now, gain.next]]),
  );
}

const ACTIVE = ORGANELLE_IDS.filter((id) => !RETIRED_ORGANELLES.includes(id));

describe("ce que donne un niveau d'un organite", () => {
  it("la valeur annoncée pour le niveau suivant est celle que l'on a une fois monté", () => {
    for (const id of ACTIVE) {
      for (const level of [1, 4, 5, 12, 19]) {
        const before = steps(player({ [id]: level }), id);
        const after = steps(player({ [id]: level + 1 }), id);
        expect(Object.keys(before).length, id).toBeGreaterThan(0);
        for (const [name, [now, next]] of Object.entries(before)) {
          expect(next ?? now, `${id} ${String(level)} ${name}`).toBe(after[name]?.[0]);
        }
      }
    }
  });

  it("chaque niveau apporte quelque chose, sauf les trajets une fois au plancher", () => {
    for (const id of ACTIVE) {
      for (let level = 1; level < maxLevelOf(player(), id); level++) {
        const state = player({ [id]: level });
        const floor =
          id === "cilia" && modifierPercent(state, "travelTime") === BALANCE.modifierFloorPercent;
        expect(
          organelleGains(state, id).some((gain) => gain.next !== null),
          `${id} ${String(level)}`,
        ).toBe(!floor);
      }
    }
  });

  it("au plus haut niveau, la valeur actuelle seule ; un APEX en a encore un devant lui", () => {
    for (const id of ACTIVE) {
      const top = maxLevelOf(player(), id);
      const gains = organelleGains(player({ [id]: top }), id);
      expect(gains.length, id).toBeGreaterThan(0);
      expect(
        gains.every((gain) => gain.next === null),
        id,
      ).toBe(true);
    }
    const land = player({ mitochondrion: 20 }, { apex: { endsAt: NOW, place: 1 } });
    expect(organelleGains(land, "mitochondrion")[0]?.next).not.toBeNull();
  });

  it("les chiffres sont ceux du moteur", () => {
    const state = player({ nursery: 3, wall: 2, receptor: 2, plasmid: 4, reticulum: 3 });
    const at = (id: OrganelleId, level: number): PlayerState => ({
      ...state,
      organelles: { ...state.organelles, [id]: level },
    });
    expect(steps(state, "mitochondrion")["production:sugar"]).toEqual([
      productionRate(state, "sugar"),
      productionRate(at("mitochondrion", 6), "sugar"),
    ]);
    expect(steps(state, "vacuole")["storage:bricks"]).toEqual([
      capacity(state, "bricks"),
      capacity(at("vacuole", 7), "bricks"),
    ]);
    expect(steps(state, "wall")["defense"]).toEqual([
      defensePower(state),
      defensePower(at("wall", 3)),
    ]);
    expect(steps(state, "receptor")).toEqual({
      spyLevel: [spyPower(state), spyPower(at("receptor", 3))],
      probes: [spyCapacity(state), spyCapacity(at("receptor", 3))],
    });
    expect(steps(state, "plasmid")).toEqual({
      genePrice: [mutationCostPercent(state), mutationCostPercent(at("plasmid", 5))],
      evolutionLevel: [4, 5],
    });
    expect(steps(state, "reticulum")["researchSpeed"]).toEqual([
      researchSpeedPercent(state),
      researchSpeedPercent(at("reticulum", 4)),
    ]);
    expect(steps(state, "nucleus")).toEqual({
      nucleusCap: [6, 7],
      storageCap: [7, 8],
      nucleusBonus: [nucleusPercent(state, "attack"), nucleusPercent(at("nucleus", 7), "attack")],
    });
  });

  it("le Centrosome : la vitesse annoncée est celle des naissances", () => {
    const plain = (nursery: number): PlayerState => player({ nucleus: 1, nursery });
    const [now, next] = steps(plain(1), "nursery")["birthSpeed"] ?? [];
    expect([now, next]).toEqual([0, 25]);
    const ratio = trainMs(plain(1), "hunter") / trainMs(plain(2), "hunter");
    expect(ratio).toBeCloseTo(1.25, 2);
  });

  it("les Jonctions : les dons par jour, et l'aide des alliés", () => {
    const state = player({ junctions: 3 });
    const next = player({ junctions: 4 });
    expect(steps(state, "junctions")).toEqual({
      donations: [donationsPerDay(state), donationsPerDay(next)],
      help: [allianceHelpPercent(state), allianceHelpPercent(next)],
    });
  });

  it("à bâtir : ce que donnera le premier niveau, et rien de ce qu'il ne change pas", () => {
    expect(steps(player({ ribosome: 0 }), "ribosome")["production:bricks"]?.[0]).toBe(0);
    expect(organelleGains(player({ nursery: 0 }), "nursery")).toEqual([]);
    expect(organelleGains(player({ reticulum: 0 }), "reticulum")).toEqual([]);
    expect(organelleGains(player({ junctions: 0 }), "junctions")).toEqual([]);
    expect(steps(player({ plasmid: 0 }), "plasmid")).toEqual({ evolutionLevel: [0, 1] });
  });

  it("au plancher des trajets, le niveau suivant n'annonce rien", () => {
    const state = player({ cilia: 19 });
    expect(modifierPercent(state, "travelTime")).toBe(BALANCE.modifierFloorPercent);
    expect(organelleGains(state, "cilia")).toEqual([
      { id: "stat", stat: "travelTime", now: BALANCE.modifierFloorPercent, next: null },
    ]);
  });

  it("Cils : un niveau qui raccourcit un trajet est toujours annoncé, héros en place compris", () => {
    const hour = 3_600_000;
    const swimmer = (cilia: number, level: number | null): PlayerState => {
      const base = player({ nucleus: 19, cilia });
      if (level === null) return base;
      const owned = { "heros-ichtyosaure": { level, stars: 0, experience: 0 } };
      return { ...base, heroes: { ...base.heroes, owned, defense: "heros-ichtyosaure" } };
    };
    for (const hero of [null, 1, 12, 30]) {
      for (let cilia = 0; cilia < maxLevelOf(player(), "cilia"); cilia++) {
        const state = swimmer(cilia, hero);
        const shorter = travelMs(swimmer(cilia + 1, hero), hour) < travelMs(state, hour);
        const gain = organelleGains(state, "cilia")[0];
        const label = `Cils ${String(cilia)}, héros ${String(hero)}`;
        expect(typeof gain?.next === "number", label).toBe(shorter);
        if (typeof gain?.next === "number") expect(gain.next, label).toBeLessThan(gain.now);
      }
    }
    const cut = (cilia: number): number => (travelMs(swimmer(cilia, 1), hour) / hour - 1) * 100;
    const close = organelleGains(swimmer(15, 1), "cilia")[0];
    expect(close?.now).toBeCloseTo(cut(15), 1);
    expect(close?.next).toBeCloseTo(cut(16), 1);
  });

  it("tous les gènes pris : plus de prix des gènes", () => {
    const taken = [1, 2, 3].flatMap((row) =>
      MUTATION_IDS.filter((id) => BALANCE.mutations[id].row === row).slice(0, 2),
    );
    const full = player({ plasmid: 10 }, { mutations: taken });
    expect(openRow(full)).toBeNull();
    expect(Object.keys(steps(full, "plasmid"))).toEqual(["evolutionLevel"]);
    const left = player({ plasmid: 10 }, { mutations: taken.slice(0, -1) });
    expect(Object.keys(steps(left, "plasmid"))).toEqual(["genePrice", "evolutionLevel"]);
  });

  it("un chantier ou une file : le gain annoncé est celui du niveau que la fiche vend", () => {
    const building = (organelle: OrganelleId, toLevel: number): Partial<PlayerState> => ({
      construction: { organelle, toLevel, endsAt: NOW + 1000, helped: false },
    });
    const core = player({}, building("nucleus", 7));
    expect(soldLevel(core, "nucleus")).toBe(8);
    expect(steps(core, "nucleus")).toEqual({
      nucleusCap: [7, 8],
      storageCap: [8, 9],
      nucleusBonus: [
        nucleusPercent(player(), "attack"),
        nucleusPercent(player({ nucleus: 8 }), "attack"),
      ],
    });
    const paid = { sugar: 0, bricks: 0, proteins: 0 };
    const queued = player(
      {},
      { ...building("vacuole", 7), buildQueue: [{ organelle: "vacuole", toLevel: 8, paid }] },
    );
    expect(soldLevel(queued, "vacuole")).toBe(9);
    expect(steps(queued, "vacuole")["storage:sugar"]).toEqual([
      capacity(player(), "sugar"),
      capacity(player({ vacuole: 9 }), "sugar"),
    ]);
  });

  it("le plafond annoncé est celui du moteur, Réserve comprise", () => {
    for (const nucleus of [1, 6, 19, 20]) {
      const state = player({ nucleus });
      const shown = steps(state, "nucleus");
      for (const id of ACTIVE.filter((one) => one !== "nucleus")) {
        const [now, next] = shown[id === "vacuole" ? "storageCap" : "nucleusCap"] ?? [];
        const allowed = (at: PlayerState, level: number): boolean =>
          upgradeBlock(at, id, level - 1) === null;
        expect(allowed(state, now ?? 0), `${id} ${String(nucleus)}`).toBe(true);
        expect(allowed(state, (now ?? 0) + 1), `${id} ${String(nucleus)}`).toBe(false);
        if (typeof next !== "number") continue;
        expect(allowed(player({ nucleus: nucleus + 1 }), next), id).toBe(true);
        expect(allowed(player({ nucleus: nucleus + 1 }), next + 1), id).toBe(false);
      }
    }
    expect(steps(player({ nucleus: 20 }), "nucleus")).toMatchObject({
      nucleusCap: [20, null],
      storageCap: [20, null],
    });
  });

  it("le dernier niveau en chantier : son gain, rien au-delà", () => {
    const top = maxLevelOf(player(), "mitochondrion");
    const last = { organelle: "mitochondrion", toLevel: top, endsAt: NOW + 1000 } as const;
    const state = player({ mitochondrion: top - 1 }, { construction: { ...last, helped: false } });
    expect(soldLevel(state, "mitochondrion")).toBe(top);
    expect(steps(state, "mitochondrion")["production:sugar"]?.[1]).toBe(
      productionRate(player({ mitochondrion: top }), "sugar"),
    );
    expect(soldLevel(player({ mitochondrion: top }), "mitochondrion")).toBeNull();
  });
});

describe("le Symbiosome, et le plafond des héros", () => {
  const owned = { "heros-limule": { level: 1, stars: 0, experience: 0 } } as const;
  const housed = (level: number, offense: "heros-limule" | null, stars = 0): PlayerState => {
    const base = player({ symbiosome: level });
    const hero = { ...owned["heros-limule"], stars };
    return { ...base, heroes: { ...base.heroes, owned: { "heros-limule": hero }, offense } };
  };

  it("sans héros à l'attaque, ce qu'il donnerait", () => {
    expect(steps(housed(3, null), "symbiosome")).toEqual({ heroAttack: [2, 3] });
  });

  it("avec un héros, ce qui compte vraiment", () => {
    expect(steps(housed(3, "heros-limule"), "symbiosome")).toEqual({ heroAttack: [2, 3] });
    const strong = housed(3, "heros-limule", 400);
    expect(heroArmyPercent(strong, "attack")).toBe(
      heroArmyPercent(housed(9, "heros-limule", 400), "attack"),
    );
    expect(steps(strong, "symbiosome")).toEqual({ heroAttack: [0, null] });
  });
});
